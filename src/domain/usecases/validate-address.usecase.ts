import Fuse from "fuse.js";
import { GeocodingProvider, GeocodingResponse } from "../gateways/services/geocoding.service.interface";

export class ValidateAddressUsecase {

  constructor(private readonly geocodingService: GeocodingProvider) { }

  async execute(address: string): Promise<any> {
    let data = await this.geocodingService.getAddress(address);

    if (!data?.results?.length) {
      return this.findBestMatchWithFuzzy(address);
    }

    if (data.results.length > 1) {
      return this.selectBestMatch(address, data.results);
    }

    return this.formatResult(data.results[0]);
  }

  private selectBestMatch(
    originalAddress: string,
    results: GeocodingResponse["results"]
  ): any {
    const fuse = new Fuse(results, {
      keys: ['formatted_address'],
      threshold: 0.5,
      includeScore: true,
      minMatchCharLength: 3,
    });

    const searchResult = fuse.search(originalAddress);

    if (!searchResult.length) {
      return this.formatResult(results[0]);
    }

    const bestMatch = searchResult[0].item;
    return this.formatResult(bestMatch);
  }

  private async findBestMatchWithFuzzy(address: string): Promise<any> {
    const addressParts = address.split(',').map(s => s.trim());
    
    if (addressParts.length >= 2) {
      const simplifiedAddress = addressParts.slice(-2).join(', ');
      const data = await this.geocodingService.getAddress(simplifiedAddress);
      
      if (data?.results?.length) {
        return this.selectBestMatch(address, data.results);
      }
    }

    return null;
  }

  private formatResult(result: GeocodingResponse['results'][0]): any {
    return {
      street: result.address_components.street,
      city: result.address_components.city,
      state: result.address_components.state,
      zipCode: result.address_components.zip,
      formattedAddress: result.formatted_address,
      accuracy: result.accuracy,
      accuracyType: result.accuracy_type,
      fullResult: result,
    };
  }
}