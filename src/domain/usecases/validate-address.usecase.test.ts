import { ValidateAddressUsecase } from "./validate-address.usecase";
import { GeocodingProvider, GeocodingResponse } from "../gateways/services/geocoding.service.interface";
import { AccuracyStatusEnum } from "../enums/accuracy-status.enum";

function makeSut() {
  const geocodingServiceMock = {
    getAddress: jest.fn(),
  } as unknown as jest.Mocked<GeocodingProvider>;

  const sut = new ValidateAddressUsecase(geocodingServiceMock);

  return {
    sut,
    geocodingServiceMock,
  };
}

function makeGeocodingResponse(
  results: GeocodingResponse["results"]
): GeocodingResponse {
  return { results };
}

function makeAddressResult(
  street: string,
  number: string,
  city: string,
  state: string,
  zip: string,
  accuracy: number = 1.0
): GeocodingResponse["results"][0] {
  return {
    address_components: {
      street,
      number,
      city,
      state,
      zip,
    },
    accuracy,
  };
}

describe("ValidateAddressUsecase", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("execute", () => {
    it("should return address result with valid status when geocoding service returns single result with high accuracy", async () => {
      const { sut, geocodingServiceMock } = makeSut();
      const address = "123 Main St, New York, NY 10001";
      const geocodingResult = makeGeocodingResponse([
        makeAddressResult("Main St", "123", "New York", "NY", "10001", 0.9),
      ]);

      geocodingServiceMock.getAddress.mockResolvedValue(geocodingResult);

      const result = await sut.execute(address);

      expect(geocodingServiceMock.getAddress).toHaveBeenCalledWith(address);
      expect(geocodingServiceMock.getAddress).toHaveBeenCalledTimes(1);
      expect(result).toEqual({
        street: "Main St",
        number: "123",
        city: "New York",
        state: "NY",
        zipCode: "10001",
        status: AccuracyStatusEnum.VALID,
      });
    });

    it("should return first result when geocoding service returns multiple results", async () => {
      const { sut, geocodingServiceMock } = makeSut();
      const address = "123 Main Street, New York";
      const geocodingResult = makeGeocodingResponse([
        makeAddressResult("Main Ave", "123", "New York", "NY", "10001", 0.9),
        makeAddressResult("Main Street", "123", "New York", "NY", "10001", 0.9),
        makeAddressResult("Main Blvd", "123", "New York", "NY", "10002", 0.9),
      ]);

      geocodingServiceMock.getAddress.mockResolvedValue(geocodingResult);

      const result = await sut.execute(address);

      expect(geocodingServiceMock.getAddress).toHaveBeenCalledWith(address);
      expect(geocodingServiceMock.getAddress).toHaveBeenCalledTimes(1);
      expect(result.street).toBe("Main Ave");
      expect(result.number).toBe("123");
      expect(result.city).toBe("New York");
      expect(result.state).toBe("NY");
      expect(result.zipCode).toBe("10001");
      expect(result.status).toBe(AccuracyStatusEnum.VALID);
    });

    it("should return first result when fuse.js finds no match in multiple results", async () => {
      const { sut, geocodingServiceMock } = makeSut();
      const address = "Completely Different Address";
      const geocodingResult = makeGeocodingResponse([
        makeAddressResult("Main St", "123", "New York", "NY", "10001", 0.9),
        makeAddressResult("Oak Ave", "456", "Los Angeles", "CA", "90001", 0.9),
      ]);

      geocodingServiceMock.getAddress.mockResolvedValue(geocodingResult);

      const result = await sut.execute(address);

      expect(result.street).toBe("Main St");
      expect(result.number).toBe("123");
      expect(result.city).toBe("New York");
      expect(result.state).toBe("NY");
      expect(result.zipCode).toBe("10001");
      expect(result.status).toBe(AccuracyStatusEnum.VALID);
    });

    it("should call fuzzy search when geocoding service returns no results", async () => {
      const { sut, geocodingServiceMock } = makeSut();
      const address = "123 Main St, New York, NY 10001";
      const emptyResult = makeGeocodingResponse([]);
      const fuzzyResult = makeGeocodingResponse([
        makeAddressResult("Main Street", "123", "New York", "NY", "10001", 0.9),
      ]);

      geocodingServiceMock.getAddress
        .mockResolvedValueOnce(emptyResult)
        .mockResolvedValueOnce(fuzzyResult);

      const result = await sut.execute(address);

      expect(geocodingServiceMock.getAddress).toHaveBeenCalledWith(address);
      expect(geocodingServiceMock.getAddress).toHaveBeenCalledWith(
        "New York, NY 10001"
      );
      expect(geocodingServiceMock.getAddress).toHaveBeenCalledTimes(2);
      expect(result).not.toBeNull();
      expect(result.street).toBe("Main Street");
      expect(result.number).toBe("123");
      expect(result.city).toBe("New York");
      expect(result.state).toBe("NY");
      expect(result.zipCode).toBe("10001");
      expect(result.status).toBe(AccuracyStatusEnum.VALID);
    });

    it("should return null when both initial and fuzzy search return no results", async () => {
      const { sut, geocodingServiceMock } = makeSut();
      const address = "123 Main St, New York, NY 10001";
      const emptyResult = makeGeocodingResponse([]);

      geocodingServiceMock.getAddress
        .mockResolvedValueOnce(emptyResult)
        .mockResolvedValueOnce(emptyResult);

      const result = await sut.execute(address);

      expect(geocodingServiceMock.getAddress).toHaveBeenCalledWith(address);
      expect(geocodingServiceMock.getAddress).toHaveBeenCalledWith(
        "New York, NY 10001"
      );
      expect(geocodingServiceMock.getAddress).toHaveBeenCalledTimes(2);
      expect(result).toBeNull();
    });

    it("should return null when address has less than two parts separated by comma", async () => {
      const { sut, geocodingServiceMock } = makeSut();
      const address = "New York";
      const emptyResult = makeGeocodingResponse([]);

      geocodingServiceMock.getAddress.mockResolvedValue(emptyResult);

      const result = await sut.execute(address);

      expect(geocodingServiceMock.getAddress).toHaveBeenCalledWith(address);
      expect(geocodingServiceMock.getAddress).toHaveBeenCalledTimes(1);
      expect(result).toBeNull();
    });

    it("should return null when address has only one part", async () => {
      const { sut, geocodingServiceMock } = makeSut();
      const address = "123 Main Street";
      const emptyResult = makeGeocodingResponse([]);

      geocodingServiceMock.getAddress.mockResolvedValue(emptyResult);

      const result = await sut.execute(address);

      expect(geocodingServiceMock.getAddress).toHaveBeenCalledWith(address);
      expect(geocodingServiceMock.getAddress).toHaveBeenCalledTimes(1);
      expect(result).toBeNull();
    });

    it("should handle fuzzy search with address containing multiple commas", async () => {
      const { sut, geocodingServiceMock } = makeSut();
      const address = "123 Main St, Apt 4B, New York, NY 10001";
      const emptyResult = makeGeocodingResponse([]);
      const fuzzyResult = makeGeocodingResponse([
        makeAddressResult("Main St", "123", "New York", "NY", "10001", 0.9),
      ]);

      geocodingServiceMock.getAddress
        .mockResolvedValueOnce(emptyResult)
        .mockResolvedValueOnce(fuzzyResult);

      const result = await sut.execute(address);

      expect(geocodingServiceMock.getAddress).toHaveBeenCalledWith(address);
      expect(geocodingServiceMock.getAddress).toHaveBeenCalledWith(
        "New York, NY 10001"
      );
      expect(result).not.toBeNull();
      expect(result.street).toBe("Main St");
      expect(result.number).toBe("123");
      expect(result.city).toBe("New York");
      expect(result.state).toBe("NY");
      expect(result.zipCode).toBe("10001");
    });

    it("should throw error when geocoding service throws error", async () => {
      const { sut, geocodingServiceMock } = makeSut();
      const address = "123 Main St, New York, NY 10001";
      const error = new Error("Geocoding API error");

      geocodingServiceMock.getAddress.mockRejectedValue(error);

      await expect(sut.execute(address)).rejects.toThrow("Geocoding API error");
      expect(geocodingServiceMock.getAddress).toHaveBeenCalledWith(address);
      expect(geocodingServiceMock.getAddress).toHaveBeenCalledTimes(1);
    });

    it("should throw error when fuzzy search throws error", async () => {
      const { sut, geocodingServiceMock } = makeSut();
      const address = "123 Main St, New York, NY 10001";
      const emptyResult = makeGeocodingResponse([]);
      const error = new Error("Geocoding API error");

      geocodingServiceMock.getAddress
        .mockResolvedValueOnce(emptyResult)
        .mockRejectedValueOnce(error);

      await expect(sut.execute(address)).rejects.toThrow("Geocoding API error");
      expect(geocodingServiceMock.getAddress).toHaveBeenCalledTimes(2);
    });

    it("should return corrected status when accuracy is between 0.3 and 0.85", async () => {
      const { sut, geocodingServiceMock } = makeSut();
      const address = "123 Main St, New York, NY 10001";
      const geocodingResult = makeGeocodingResponse([
        makeAddressResult("Main St", "123", "New York", "NY", "10001", 0.5),
      ]);

      geocodingServiceMock.getAddress.mockResolvedValue(geocodingResult);

      const result = await sut.execute(address);

      expect(result.street).toBe("Main St");
      expect(result.number).toBe("123");
      expect(result.city).toBe("New York");
      expect(result.state).toBe("NY");
      expect(result.zipCode).toBe("10001");
      expect(result.status).toBe(AccuracyStatusEnum.CORRECTED);
    });

    it("should return unverifiable status when accuracy is less than 0.3", async () => {
      const { sut, geocodingServiceMock } = makeSut();
      const address = "123 Main St, New York, NY 10001";
      const geocodingResult = makeGeocodingResponse([
        makeAddressResult("Main St", "123", "New York", "NY", "10001", 0.2),
      ]);

      geocodingServiceMock.getAddress.mockResolvedValue(geocodingResult);

      const result = await sut.execute(address);

      expect(result.street).toBe("Main St");
      expect(result.number).toBe("123");
      expect(result.city).toBe("New York");
      expect(result.state).toBe("NY");
      expect(result.zipCode).toBe("10001");
      expect(result.status).toBe(AccuracyStatusEnum.UNVERIFIABLE);
    });

    it("should return valid status when accuracy is exactly 0.85", async () => {
      const { sut, geocodingServiceMock } = makeSut();
      const address = "123 Main St, New York, NY 10001";
      const geocodingResult = makeGeocodingResponse([
        makeAddressResult("Main St", "123", "New York", "NY", "10001", 0.85),
      ]);

      geocodingServiceMock.getAddress.mockResolvedValue(geocodingResult);

      const result = await sut.execute(address);

      expect(result.status).toBe(AccuracyStatusEnum.VALID);
    });

    it("should return corrected status when accuracy is exactly 0.3", async () => {
      const { sut, geocodingServiceMock } = makeSut();
      const address = "123 Main St, New York, NY 10001";
      const geocodingResult = makeGeocodingResponse([
        makeAddressResult("Main St", "123", "New York", "NY", "10001", 0.3),
      ]);

      geocodingServiceMock.getAddress.mockResolvedValue(geocodingResult);

      const result = await sut.execute(address);

      expect(result.status).toBe(AccuracyStatusEnum.CORRECTED);
    });
  });
});

