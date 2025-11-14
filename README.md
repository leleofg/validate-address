# Validate Address Project

## Overview

- This project uses AWS Lambda and API Gateway and everything managed through the serverless framework v3.
- Cloudwatch to observalibity and logs.
- Zod to schema validation.
- Fuse.js to typos.
- Geocod.io API to perform address lookups.

## Decisions

- Why AWS Lambda and API Gateway? Since the application does not require ultra-low latency responses and the expected traffic volume was not specified in the requirements, using AWS Lambda is a suitable choice. Cold starts are also not a concern for this project. Additionally, the final bundle size of the Lambda function is very small, which keeps cold start times to just a few milliseconds.

Advantages:

- Cost efficiency, as the service incurs charges only when invoked
- Automatic scaling without any operational overhead
- Simple deployment and minimal infrastructure management
- No need for a dedicated team to provision or maintain a Kubernetes cluster, for example
- Fully leveraging the benefits of a serverless architecture

Why Geocod.io API? I chose to use the Geocod.io API because it provides a simple, reliable, and well-documented solution for address geocoding in the United States. The API offers accurate results, supports typo-tolerant queries, and includes useful data enrichment features that align well with the project requirements. In addition, the integration is straightforward, the pricing model is transparent, and the service is easy to test during development. These factors made Geocod.io a practical and efficient choice for handling address lookup in this project.

## Cursor

I chose to use Cursor in this project to increase development productivity, enforce consistent coding standards, and reduce errors across the codebase. By leveraging custom rules (such as @rules/test.mdc), Cursor helps me standardize unit tests and streamline repetitive tasks, allowing for faster delivery without compromising quality. It also simplifies onboarding for future contributors and improves the overall code review workflow by ensuring cleaner and more structured code from the start.

## Validate Address API

Endpoint

POST http://0.0.0.0:3000/validate-address

### Request Body

The request must contain a single field:

```
{
  "address": "1109 Highland, Arlington, VA 22201"
}
```

address — required
A full address as a string.
The API will process the string and attempt to validate or correct it.

Request validation:

```
[
    {
        "code": "invalid_type",
        "expected": "string",
        "received": "undefined",
        "path": [
            "address"
        ],
        "message": "Required"
    }
]
```

### Response Format

The API returns a JSON object representing the processed address:

```
{
  "street": "Highland",
  "number": "1109",
  "city": "Arlington",
  "state": "VA",
  "zipCode": "22201",
  "status": "valid"
}
```

### Field Descriptions:

street — Extracted street name
number — House or building number
city — Resolved city
state — Resolved state
zipCode — Resolved ZIP code
status — Validation result (always returned)

### Status Values:

The status field indicates the reliability of the address resolution:
- valid — The address was verified with high accuracy.
- corrected — The address had minor errors (typos, formatting issues) and was automatically corrected.
- unverifiable — The address could not be verified.

### Error Handling:

If the address is invalid or cannot be matched, the API returns status: "unverifiable".
Any internal or unexpected errors (e.g., server error 500) also return:

```
{
  "status": "unverifiable"
}
```

## Before Running

This project uses the Geocod.io API to perform address lookups.
To run the application locally, you must configure the GEOCOD_IO_API_KEY environment variable, at .env file.

How to set it up:

- Create a free account at the Geocod.io website.
- After logging in, generate your API key.
- Set the environment variable before running the project, for example:

```
GEOCOD_IO_API_KEY=your_api_key_here
```

## Running

```
npm run start
```

## Testing

```
npm test
```
