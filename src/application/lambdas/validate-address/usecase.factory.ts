import { GeocodioProvider } from "@src/application/provider/geocodio.provider";
import { GeocodingService } from "@src/application/services/geocoding.service";
import { ValidateAddressUsecase } from "@src/domain/usecases/validate-address.usecase";

const geocodingService = new GeocodingService(new GeocodioProvider(process.env.GEOCOD_IO_API_KEY));

export const usecase = new ValidateAddressUsecase(
  geocodingService
);
