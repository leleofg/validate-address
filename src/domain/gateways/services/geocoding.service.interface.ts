export interface GeocodingProvider {
    getAddress(address: string): Promise<GeocodingResponse>;
}

export interface GeocodingResponse {
    results: Array<{
        formatted_address: string;
            address_components: {
            street: string;
            city: string;
            state: string;
            zip: string;
        };
        accuracy: number;
        accuracy_type?: string;
    }>;
}