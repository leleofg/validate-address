import { GeocodingProvider, GeocodingResponse } from "@src/domain/gateways/services/geocoding.service.interface";

export class GeocodingService implements GeocodingProvider {

  constructor(private readonly geocodingProvider: GeocodingProvider) {}

  async getAddress(address: string): Promise<GeocodingResponse> {
    const result = await this.geocodingProvider.getAddress(address);
    return result;
  }
}