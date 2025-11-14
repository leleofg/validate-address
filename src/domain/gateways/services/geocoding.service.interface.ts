export interface GeocodingProvider {
    getAddress(address: string): Promise<GeocodingResponse>;
}

export interface GeocodingResponse {
    results: Array<{
        address_components: {
            street: string;
            number: string;
            city: string;
            state: string;
            zip: string;
        };
        accuracy: number;
    }>;
}