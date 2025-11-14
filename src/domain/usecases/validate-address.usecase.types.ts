export interface ValidateAddressResponse {
  street?: string;
  number?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  status: string;
}