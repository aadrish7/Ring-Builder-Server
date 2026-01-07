import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Configuration from environment variables
const KLAVIYO_PRIVATE_API_KEY = process.env.KLAVIYO_PRIVATE_API_KEY;
const KLAVIYO_API_REVISION = process.env.KLAVIYO_API_REVISION || '2024-02-15';
const KLAVIYO_METRIC_NAME = process.env.KLAVIYO_METRIC_NAME || 'Ring Builder Submitted';

// Middleware
app.use(cors());
app.use(express.json());

// Validate input (email OR phone required)
function validateLead(body) {
  const errors = [];

  const lead = {
    // profile
    email: typeof body.profile?.email === 'string' ? body.profile.email.trim() : undefined,
    phone_number:
      typeof body.profile?.phone_number === 'string'
        ? body.profile.phone_number.trim()
        : undefined,
    first_name:
      typeof body.profile?.first_name === 'string'
        ? body.profile.first_name.trim()
        : undefined,
    last_name:
      typeof body.profile?.last_name === 'string'
        ? body.profile.last_name.trim()
        : undefined,

    // event
    event: body.event,
  };

  if (!lead.email && !lead.phone_number) {
    errors.push('Either email or phone_number is required');
  }

  if (!lead.event?.properties?.model_id) {
    errors.push('model_id is required');
  }

  if (lead.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lead.email)) {
    errors.push('email is invalid');
  }

  return { valid: errors.length === 0, errors, lead };
}

// Build Klaviyo Events API payload
function buildKlaviyoEventPayload(lead) {
  const now = new Date().toISOString();

  const profileAttributes = {};
  if (lead.email) profileAttributes.email = lead.email;
  if (lead.phone_number) profileAttributes.phone_number = lead.phone_number;
  if (lead.first_name) profileAttributes.first_name = lead.first_name;
  if (lead.last_name) profileAttributes.last_name = lead.last_name;

  return {
    data: {
      type: 'event',
      attributes: {
        profile: {
          data: {
            type: 'profile',
            attributes: profileAttributes,
          },
        },
        metric: {
          data: {
            type: 'metric',
            attributes: { name: KLAVIYO_METRIC_NAME },
          },
        },
        properties: lead.event.properties,
        time: now,
        unique_id: `${lead.email || lead.phone_number}:${lead.event.properties.model_id}:${Date.now()}`,
      },
    },
  };
}

// Send event to Klaviyo
async function sendKlaviyoEvent(payload) {
  try {
    const res = await fetch('https://a.klaviyo.com/api/events/', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Authorization': `Klaviyo-API-Key ${KLAVIYO_PRIVATE_API_KEY}`,
        'revision': KLAVIYO_API_REVISION,
      },
      body: JSON.stringify(payload),
    });

    return res.status === 202;
  } catch (error) {
    console.error('Error sending event to Klaviyo:', error);
    return false;
  }
}

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Main endpoint - POST /api/events
app.post('/api/events', async (req, res) => {
  try {
    const { valid, errors, lead } = validateLead(req.body);

    if (!valid) {
      return res.status(400).json({ 
        error: 'Invalid input', 
        details: errors 
      });
    }

    const payload = buildKlaviyoEventPayload(lead);
    const success = await sendKlaviyoEvent(payload);

    return res.status(success ? 202 : 502).json({ 
      status: success ? 'accepted' : 'upstream_error' 
    });
  } catch (err) {
    console.error('Server error:', err);
    return res.status(500).json({ 
      error: 'Server error', 
      message: String(err) 
    });
  }
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
  console.log(`📮 Events endpoint: http://localhost:${PORT}/api/events`);
});
