/**
 * Unit tests for GeocodingService
 * Validates: Requirements 3.1, 3.2, 3.3, 3.4, 3.5
 */

// Mock axios before importing the service
jest.mock("axios", () => ({
  __esModule: true,
  default: {
    get: jest.fn()
  }
}));

jest.mock("../../../utils/logger", () => ({
  __esModule: true,
  default: {
    warn: jest.fn(),
    info: jest.fn(),
    error: jest.fn()
  }
}));

jest.mock("../../../models/Contact", () => ({
  __esModule: true,
  default: {
    findByPk: jest.fn()
  }
}));

import axios from "axios";
import { geocodeByCEP, triggerGeocodingForContact } from "../GeocodingService";
import Contact from "../../../models/Contact";
import logger from "../../../utils/logger";

const mockedAxiosGet = (axios as any).get as jest.Mock;
const mockedFindByPk = Contact.findByPk as jest.Mock;

describe("GeocodingService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("geocodeByCEP", () => {
    it("should return coordinates when ViaCEP and Nominatim succeed", async () => {
      mockedAxiosGet
        .mockResolvedValueOnce({
          data: {
            cep: "01001-000",
            logradouro: "Praça da Sé",
            bairro: "Sé",
            localidade: "São Paulo",
            uf: "SP"
          }
        })
        .mockResolvedValueOnce({
          data: [{ lat: "-23.5505199", lon: "-46.6333094" }]
        });

      const result = await geocodeByCEP("01001000");

      expect(result).toEqual({
        latitude: -23.5505199,
        longitude: -46.6333094,
        source: "viacep+nominatim"
      });
      expect(mockedAxiosGet).toHaveBeenCalledTimes(2);
    });

    it("should return null for invalid CEP", async () => {
      const result = await geocodeByCEP("123");
      expect(result).toBeNull();
      expect(logger.warn).toHaveBeenCalled();
    });

    it("should return null when ViaCEP returns erro", async () => {
      mockedAxiosGet.mockResolvedValueOnce({
        data: { erro: true }
      });

      const result = await geocodeByCEP("99999999");
      expect(result).toBeNull();
      expect(logger.warn).toHaveBeenCalled();
    });

    it("should return null when ViaCEP request fails", async () => {
      mockedAxiosGet.mockRejectedValueOnce(new Error("timeout"));

      const result = await geocodeByCEP("01001000");
      expect(result).toBeNull();
      expect(logger.warn).toHaveBeenCalledWith(
        expect.stringContaining("Falha ao consultar ViaCEP")
      );
    });

    it("should return null when Nominatim returns empty results", async () => {
      mockedAxiosGet
        .mockResolvedValueOnce({
          data: {
            logradouro: "Praça da Sé",
            bairro: "Sé",
            localidade: "São Paulo",
            uf: "SP"
          }
        })
        .mockResolvedValueOnce({ data: [] });

      const result = await geocodeByCEP("01001000");
      expect(result).toBeNull();
    });

    it("should return null when Nominatim request fails", async () => {
      mockedAxiosGet
        .mockResolvedValueOnce({
          data: {
            logradouro: "Praça da Sé",
            bairro: "Sé",
            localidade: "São Paulo",
            uf: "SP"
          }
        })
        .mockRejectedValueOnce(new Error("network error"));

      const result = await geocodeByCEP("01001000");
      expect(result).toBeNull();
      expect(logger.warn).toHaveBeenCalledWith(
        expect.stringContaining("Falha ao consultar Nominatim")
      );
    });

    it("should send User-Agent header to Nominatim", async () => {
      mockedAxiosGet
        .mockResolvedValueOnce({
          data: {
            logradouro: "Rua Teste",
            bairro: "Centro",
            localidade: "Curitiba",
            uf: "PR"
          }
        })
        .mockResolvedValueOnce({
          data: [{ lat: "-25.4284", lon: "-49.2733" }]
        });

      await geocodeByCEP("80010000");

      const nominatimCall = mockedAxiosGet.mock.calls[1];
      expect(nominatimCall[1]?.headers?.["User-Agent"]).toBe(
        "HelpChats-CRM/1.0 (geocoding-service)"
      );
    });

    it("should use 5s timeout for both API calls", async () => {
      mockedAxiosGet
        .mockResolvedValueOnce({
          data: {
            logradouro: "Rua Teste",
            bairro: "Centro",
            localidade: "Curitiba",
            uf: "PR"
          }
        })
        .mockResolvedValueOnce({
          data: [{ lat: "-25.4284", lon: "-49.2733" }]
        });

      await geocodeByCEP("80010000");

      expect(mockedAxiosGet.mock.calls[0][1]?.timeout).toBe(5000);
      expect(mockedAxiosGet.mock.calls[1][1]?.timeout).toBe(5000);
    });

    it("should handle CEP with formatting (strip non-digits)", async () => {
      mockedAxiosGet
        .mockResolvedValueOnce({
          data: {
            logradouro: "Praça da Sé",
            bairro: "Sé",
            localidade: "São Paulo",
            uf: "SP"
          }
        })
        .mockResolvedValueOnce({
          data: [{ lat: "-23.5505", lon: "-46.6333" }]
        });

      const result = await geocodeByCEP("01001-000");
      expect(result).not.toBeNull();
      expect(mockedAxiosGet.mock.calls[0][0]).toContain("01001000");
    });
  });

  describe("triggerGeocodingForContact", () => {
    it("should skip when contact not found", async () => {
      mockedFindByPk.mockResolvedValue(null);

      await triggerGeocodingForContact(999);

      expect(logger.warn).toHaveBeenCalledWith(
        expect.stringContaining("não encontrado")
      );
    });

    it("should skip when contact already has coordinates (Req 3.4)", async () => {
      const mockContact = {
        id: 1,
        latitude: -23.55,
        longitude: -46.63,
        cep: "01001000",
        update: jest.fn()
      };
      mockedFindByPk.mockResolvedValue(mockContact);

      await triggerGeocodingForContact(1);

      expect(mockContact.update).not.toHaveBeenCalled();
      expect(mockedAxiosGet).not.toHaveBeenCalled();
    });

    it("should skip when contact has no CEP", async () => {
      const mockContact = {
        id: 1,
        latitude: null,
        longitude: null,
        cep: null,
        update: jest.fn()
      };
      mockedFindByPk.mockResolvedValue(mockContact);

      await triggerGeocodingForContact(1);

      expect(mockContact.update).not.toHaveBeenCalled();
    });

    it("should geocode and update contact when CEP present and no coordinates", async () => {
      const mockContact = {
        id: 1,
        latitude: null,
        longitude: null,
        cep: "01001000",
        update: jest.fn()
      };
      mockedFindByPk.mockResolvedValue(mockContact);

      mockedAxiosGet
        .mockResolvedValueOnce({
          data: {
            logradouro: "Praça da Sé",
            bairro: "Sé",
            localidade: "São Paulo",
            uf: "SP"
          }
        })
        .mockResolvedValueOnce({
          data: [{ lat: "-23.5505199", lon: "-46.6333094" }]
        });

      await triggerGeocodingForContact(1);

      expect(mockContact.update).toHaveBeenCalledWith({
        latitude: -23.5505199,
        longitude: -46.6333094
      });
    });

    it("should log error and not throw on failure (Req 3.3)", async () => {
      mockedFindByPk.mockRejectedValue(new Error("DB error"));

      await expect(
        triggerGeocodingForContact(1)
      ).resolves.toBeUndefined();

      expect(logger.warn).toHaveBeenCalledWith(
        expect.stringContaining("Erro ao geocodificar")
      );
    });
  });
});
