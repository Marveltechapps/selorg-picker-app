import { request } from './client';

export interface ReversePlaceDto {
  latitude: number;
  longitude: number;
  street: string;
  area: string;
  city: string;
  state: string;
  pincode: string;
  formattedAddress: string;
}

export const locationApi = {
  /** Reverse-geocode the device's GPS fix. The server returns Google's address or an error. */
  reverse(latitude: number, longitude: number) {
    return request<ReversePlaceDto>('/maps/reverse', {
      query: { lat: latitude, lng: longitude },
      timeoutMs: 12000,
    });
  },
};
