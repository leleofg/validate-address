import { GeocodingProvider, GeocodingResponse } from "@src/domain/gateways/services/geocoding.service.interface";

export class GeocodioProvider implements GeocodingProvider {
  constructor(private readonly apiKey: string) {}

  async getAddress(address: string): Promise<GeocodingResponse> {
    const response = await fetch(
      `https://api.geocod.io/v1.9/geocode?q=${encodeURIComponent(address)}&api_key=${this.apiKey}`
    );
    
    if (!response.ok) {
      throw new Error(`Geocoding API error: ${response.statusText}`);
    }

    const data = await response.json() as GeocodingResponse;
    return data;
  }
}