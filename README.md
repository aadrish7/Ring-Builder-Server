# Klaviyo Event Server

A modern Node.js Express server for tracking events to Klaviyo, converted from AWS Lambda.

## Features

- ✅ Express-based REST API
- ✅ Environment variable configuration
- ✅ Input validation (email or phone required)
- ✅ Klaviyo Events API integration
- ✅ CORS enabled
- ✅ Error handling

## Setup

1. Install dependencies:
```bash
npm install
```

2. Configure environment variables in `.env`:
```
KLAVIYO_PRIVATE_API_KEY=your_api_key_here
KLAVIYO_API_REVISION=2024-02-15
KLAVIYO_METRIC_NAME=Ring Builder Submitted
PORT=3000
```

3. Start the server:
```bash
npm start
```

For development with auto-reload:
```bash
npm run dev
```

## API Endpoints

### Health Check
```
GET /health
```

### Submit Event
```
POST /api/events
```

**Request Body:**
```json
{
  "profile": {
    "email": "user@example.com",
    "phone_number": "+1234567890",
    "first_name": "John",
    "last_name": "Doe"
  },
  "event": {
    "properties": {
      "model_id": "ring-model-123",
      "ring_size": "7",
      "metal_type": "gold"
    }
  }
}
```

**Response (Success):**
```json
{
  "status": "accepted"
}
```

## Testing

Test with curl:
```bash
curl -X POST http://localhost:3000/api/events \
  -H "Content-Type: application/json" \
  -d @test-request.json
```

## Validation Rules

- Either `email` OR `phone_number` is required
- `model_id` in event properties is required
- Email must be valid format if provided
