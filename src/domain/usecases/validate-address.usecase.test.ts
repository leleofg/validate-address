import { ValidateAddressUsecase } from "./validate-address.usecase";
import { GeocodingProvider, GeocodingResponse } from "../gateways/services/geocoding.service.interface";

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
  formattedAddress: string,
  street: string,
  city: string,
  state: string,
  zip: string,
  accuracy: number = 1.0,
  accuracyType?: string
): GeocodingResponse["results"][0] {
  return {
    formatted_address: formattedAddress,
    address_components: {
      street,
      city,
      state,
      zip,
    },
    accuracy,
    accuracy_type: accuracyType,
  };
}

describe("ValidateAddressUsecase", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("execute", () => {
    it("should return formatted address result when geocoding service returns single result", async () => {
      const { sut, geocodingServiceMock } = makeSut();
      const address = "123 Main St, New York, NY 10001";
      const geocodingResult = makeGeocodingResponse([
        makeAddressResult(
          "123 Main St, New York, NY 10001",
          "123 Main St",
          "New York",
          "NY",
          "10001",
          1.0,
          "rooftop"
        ),
      ]);

      geocodingServiceMock.getAddress.mockResolvedValue(geocodingResult);

      const result = await sut.execute(address);

      expect(geocodingServiceMock.getAddress).toHaveBeenCalledWith(address);
      expect(geocodingServiceMock.getAddress).toHaveBeenCalledTimes(1);
      expect(result).toEqual({
        street: "123 Main St",
        city: "New York",
        state: "NY",
        zipCode: "10001",
        formattedAddress: "123 Main St, New York, NY 10001",
        accuracy: 1.0,
        accuracyType: "rooftop",
        fullResult: geocodingResult.results[0],
      });
    });

    it("should return best match using fuse.js when geocoding service returns multiple results", async () => {
      const { sut, geocodingServiceMock } = makeSut();
      const address = "123 Main Street, New York";
      const geocodingResult = makeGeocodingResponse([
        makeAddressResult(
          "123 Main Ave, New York, NY 10001",
          "123 Main Ave",
          "New York",
          "NY",
          "10001"
        ),
        makeAddressResult(
          "123 Main Street, New York, NY 10001",
          "123 Main Street",
          "New York",
          "NY",
          "10001"
        ),
        makeAddressResult(
          "123 Main Blvd, New York, NY 10002",
          "123 Main Blvd",
          "New York",
          "NY",
          "10002"
        ),
      ]);

      geocodingServiceMock.getAddress.mockResolvedValue(geocodingResult);

      const result = await sut.execute(address);

      expect(geocodingServiceMock.getAddress).toHaveBeenCalledWith(address);
      expect(geocodingServiceMock.getAddress).toHaveBeenCalledTimes(1);
      expect(result.formattedAddress).toBe("123 Main Street, New York, NY 10001");
      expect(result.street).toBe("123 Main Street");
      expect(result.city).toBe("New York");
      expect(result.state).toBe("NY");
      expect(result.zipCode).toBe("10001");
    });

    it("should return first result when fuse.js finds no match in multiple results", async () => {
      const { sut, geocodingServiceMock } = makeSut();
      const address = "Completely Different Address";
      const geocodingResult = makeGeocodingResponse([
        makeAddressResult(
          "123 Main St, New York, NY 10001",
          "123 Main St",
          "New York",
          "NY",
          "10001"
        ),
        makeAddressResult(
          "456 Oak Ave, Los Angeles, CA 90001",
          "456 Oak Ave",
          "Los Angeles",
          "CA",
          "90001"
        ),
      ]);

      geocodingServiceMock.getAddress.mockResolvedValue(geocodingResult);

      const result = await sut.execute(address);

      expect(result.formattedAddress).toBe("123 Main St, New York, NY 10001");
      expect(result.street).toBe("123 Main St");
    });

    it("should call fuzzy search when geocoding service returns no results", async () => {
      const { sut, geocodingServiceMock } = makeSut();
      const address = "123 Main St, New York, NY 10001";
      const emptyResult = makeGeocodingResponse([]);
      const fuzzyResult = makeGeocodingResponse([
        makeAddressResult(
          "123 Main Street, New York, NY 10001",
          "123 Main Street",
          "New York",
          "NY",
          "10001"
        ),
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
      expect(result.formattedAddress).toBe("123 Main Street, New York, NY 10001");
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
        makeAddressResult(
          "123 Main St, New York, NY 10001",
          "123 Main St",
          "New York",
          "NY",
          "10001"
        ),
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

    it("should return formatted result with all fields including optional accuracyType", async () => {
      const { sut, geocodingServiceMock } = makeSut();
      const address = "123 Main St, New York, NY 10001";
      const geocodingResult = makeGeocodingResponse([
        makeAddressResult(
          "123 Main St, New York, NY 10001",
          "123 Main St",
          "New York",
          "NY",
          "10001",
          0.9,
          "range_interpolation"
        ),
      ]);

      geocodingServiceMock.getAddress.mockResolvedValue(geocodingResult);

      const result = await sut.execute(address);

      expect(result.street).toBe("123 Main St");
      expect(result.city).toBe("New York");
      expect(result.state).toBe("NY");
      expect(result.zipCode).toBe("10001");
      expect(result.formattedAddress).toBe("123 Main St, New York, NY 10001");
      expect(result.accuracy).toBe(0.9);
      expect(result.accuracyType).toBe("range_interpolation");
      expect(result.fullResult).toEqual(geocodingResult.results[0]);
    });

    it("should return formatted result without accuracyType when not provided", async () => {
      const { sut, geocodingServiceMock } = makeSut();
      const address = "123 Main St, New York, NY 10001";
      const geocodingResult = makeGeocodingResponse([
        makeAddressResult(
          "123 Main St, New York, NY 10001",
          "123 Main St",
          "New York",
          "NY",
          "10001",
          1.0
        ),
      ]);

      geocodingServiceMock.getAddress.mockResolvedValue(geocodingResult);

      const result = await sut.execute(address);

      expect(result.accuracyType).toBeUndefined();
      expect(result.accuracy).toBe(1.0);
    });
  });
});

