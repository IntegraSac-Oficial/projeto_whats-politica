/**
 * Unit tests for UpdateContactService
 * Validates: Requirements 1.7, 1.8, 1.9, 3.1
 */

jest.mock("../../../models/Contact", () => ({
  __esModule: true,
  default: {
    findOne: jest.fn()
  }
}));

jest.mock("../../../models/ContactCustomField", () => ({
  __esModule: true,
  default: {
    findAll: jest.fn(),
    create: jest.fn(),
    destroy: jest.fn()
  }
}));

jest.mock("../../GeocodingService/GeocodingService", () => ({
  __esModule: true,
  triggerGeocodingForContact: jest.fn()
}));

import UpdateContactService from "../UpdateContactService";
import Contact from "../../../models/Contact";
import { triggerGeocodingForContact } from "../../GeocodingService/GeocodingService";

const mockedFindOne = Contact.findOne as jest.Mock;
const mockedTriggerGeocoding = triggerGeocodingForContact as jest.Mock;

function createMockContact(overrides: Record<string, any> = {}) {
  const data: Record<string, any> = {
    id: 1,
    companyId: 1,
    latitude: null,
    longitude: null,
    ...overrides
  };
  return {
    ...data,
    update: jest.fn().mockResolvedValue(undefined),
    reload: jest.fn().mockResolvedValue(undefined)
  };
}

describe("UpdateContactService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("CPF validation (Req 1.7)", () => {
    it("should throw AppError for invalid CPF", async () => {
      const contact = createMockContact();
      mockedFindOne.mockResolvedValue(contact);

      await expect(
        UpdateContactService({
          contactData: { cpf: "12345678901" },
          contactId: "1",
          companyId: 1
        })
      ).rejects.toMatchObject({ message: "CPF inválido", statusCode: 400 });
    });

    it("should throw AppError for CPF with all same digits", async () => {
      const contact = createMockContact();
      mockedFindOne.mockResolvedValue(contact);

      await expect(
        UpdateContactService({
          contactData: { cpf: "11111111111" },
          contactId: "1",
          companyId: 1
        })
      ).rejects.toMatchObject({ message: "CPF inválido", statusCode: 400 });
    });

    it("should accept valid CPF (529.982.247-25)", async () => {
      const contact = createMockContact();
      mockedFindOne.mockResolvedValue(contact);

      await expect(
        UpdateContactService({
          contactData: { cpf: "52998224725" },
          contactId: "1",
          companyId: 1
        })
      ).resolves.toBeDefined();
    });

    it("should skip CPF validation when cpf is empty string", async () => {
      const contact = createMockContact();
      mockedFindOne.mockResolvedValue(contact);

      await expect(
        UpdateContactService({
          contactData: { cpf: "" },
          contactId: "1",
          companyId: 1
        })
      ).resolves.toBeDefined();
    });

    it("should skip CPF validation when cpf is not provided", async () => {
      const contact = createMockContact();
      mockedFindOne.mockResolvedValue(contact);

      await expect(
        UpdateContactService({
          contactData: { name: "Test" },
          contactId: "1",
          companyId: 1
        })
      ).resolves.toBeDefined();
    });
  });

  describe("CEP validation (Req 1.8)", () => {
    it("should throw AppError for CEP with letters", async () => {
      const contact = createMockContact();
      mockedFindOne.mockResolvedValue(contact);

      await expect(
        UpdateContactService({
          contactData: { cep: "0100100A" },
          contactId: "1",
          companyId: 1
        })
      ).rejects.toMatchObject({
        message: "CEP deve conter exatamente 8 dígitos numéricos",
        statusCode: 400
      });
    });

    it("should throw AppError for CEP with wrong length", async () => {
      const contact = createMockContact();
      mockedFindOne.mockResolvedValue(contact);

      await expect(
        UpdateContactService({
          contactData: { cep: "1234567" },
          contactId: "1",
          companyId: 1
        })
      ).rejects.toMatchObject({
        message: "CEP deve conter exatamente 8 dígitos numéricos",
        statusCode: 400
      });
    });

    it("should accept valid CEP with 8 digits", async () => {
      const contact = createMockContact();
      mockedFindOne.mockResolvedValue(contact);

      await expect(
        UpdateContactService({
          contactData: { cep: "01001000" },
          contactId: "1",
          companyId: 1
        })
      ).resolves.toBeDefined();
    });

    it("should accept CEP with formatting (strips non-digits)", async () => {
      const contact = createMockContact();
      mockedFindOne.mockResolvedValue(contact);

      await expect(
        UpdateContactService({
          contactData: { cep: "01001-000" },
          contactId: "1",
          companyId: 1
        })
      ).resolves.toBeDefined();
    });

    it("should skip CEP validation when cep is empty", async () => {
      const contact = createMockContact();
      mockedFindOne.mockResolvedValue(contact);

      await expect(
        UpdateContactService({
          contactData: { cep: "" },
          contactId: "1",
          companyId: 1
        })
      ).resolves.toBeDefined();
    });
  });

  describe("worksForPolitician validation (Req 1.9)", () => {
    it("should throw when worksForPolitician=true and functionRole is missing", async () => {
      const contact = createMockContact();
      mockedFindOne.mockResolvedValue(contact);

      await expect(
        UpdateContactService({
          contactData: { worksForPolitician: true },
          contactId: "1",
          companyId: 1
        })
      ).rejects.toMatchObject({
        message: "Campo 'Função' é obrigatório quando 'Trabalha para o político' está ativo",
        statusCode: 400
      });
    });

    it("should throw when worksForPolitician=true and functionRole is empty string", async () => {
      const contact = createMockContact();
      mockedFindOne.mockResolvedValue(contact);

      await expect(
        UpdateContactService({
          contactData: { worksForPolitician: true, functionRole: "  " },
          contactId: "1",
          companyId: 1
        })
      ).rejects.toMatchObject({
        message: "Campo 'Função' é obrigatório quando 'Trabalha para o político' está ativo",
        statusCode: 400
      });
    });

    it("should accept worksForPolitician=true with functionRole provided", async () => {
      const contact = createMockContact();
      mockedFindOne.mockResolvedValue(contact);

      await expect(
        UpdateContactService({
          contactData: { worksForPolitician: true, functionRole: "Assessor" },
          contactId: "1",
          companyId: 1
        })
      ).resolves.toBeDefined();
    });

    it("should accept worksForPolitician=false without functionRole", async () => {
      const contact = createMockContact();
      mockedFindOne.mockResolvedValue(contact);

      await expect(
        UpdateContactService({
          contactData: { worksForPolitician: false },
          contactId: "1",
          companyId: 1
        })
      ).resolves.toBeDefined();
    });
  });

  describe("Geocoding trigger (Req 3.1)", () => {
    it("should trigger geocoding when CEP present and no coordinates in data or contact", async () => {
      const contact = createMockContact({ latitude: null, longitude: null });
      mockedFindOne.mockResolvedValue(contact);

      await UpdateContactService({
        contactData: { cep: "01001000" },
        contactId: "1",
        companyId: 1
      });

      expect(mockedTriggerGeocoding).toHaveBeenCalledWith(1);
    });

    it("should NOT trigger geocoding when coordinates provided in update data", async () => {
      const contact = createMockContact({ latitude: null, longitude: null });
      mockedFindOne.mockResolvedValue(contact);

      await UpdateContactService({
        contactData: { cep: "01001000", latitude: -23.55, longitude: -46.63 },
        contactId: "1",
        companyId: 1
      });

      expect(mockedTriggerGeocoding).not.toHaveBeenCalled();
    });

    it("should NOT trigger geocoding when contact already has coordinates", async () => {
      const contact = createMockContact({ latitude: -23.55, longitude: -46.63 });
      mockedFindOne.mockResolvedValue(contact);

      await UpdateContactService({
        contactData: { cep: "01001000" },
        contactId: "1",
        companyId: 1
      });

      expect(mockedTriggerGeocoding).not.toHaveBeenCalled();
    });

    it("should NOT trigger geocoding when no CEP provided", async () => {
      const contact = createMockContact();
      mockedFindOne.mockResolvedValue(contact);

      await UpdateContactService({
        contactData: { name: "Test" },
        contactId: "1",
        companyId: 1
      });

      expect(mockedTriggerGeocoding).not.toHaveBeenCalled();
    });
  });

  describe("New fields passed to contact.update()", () => {
    it("should pass all new IntegraSac fields to contact.update()", async () => {
      const contact = createMockContact();
      mockedFindOne.mockResolvedValue(contact);

      await UpdateContactService({
        contactData: {
          name: "João",
          cpf: "52998224725",
          rg: "123456789",
          gender: "Masculino",
          street: "Rua Teste",
          addressNumber: "100",
          complement: "Apto 1",
          neighborhood: "Centro",
          city: "São Paulo",
          state: "SP",
          cep: "01001000",
          latitude: -23.55,
          longitude: -46.63,
          zonaEleitoral: "001",
          secaoEleitoral: "0001",
          tituloEleitor: "123456789012",
          profession: "Advogado",
          workplace: "Escritório X",
          worksForPolitician: true,
          functionRole: "Assessor",
          politicalParty: "Partido X",
          socialMedia: { instagram: "@joao" },
          observations: "Observação teste",
          sourceOrigin: "IntegraSac"
        },
        contactId: "1",
        companyId: 1
      });

      expect(contact.update).toHaveBeenCalledWith(
        expect.objectContaining({
          name: "João",
          cpf: "52998224725",
          rg: "123456789",
          gender: "Masculino",
          street: "Rua Teste",
          addressNumber: "100",
          complement: "Apto 1",
          neighborhood: "Centro",
          city: "São Paulo",
          state: "SP",
          cep: "01001000",
          latitude: -23.55,
          longitude: -46.63,
          zonaEleitoral: "001",
          secaoEleitoral: "0001",
          tituloEleitor: "123456789012",
          profession: "Advogado",
          workplace: "Escritório X",
          worksForPolitician: true,
          functionRole: "Assessor",
          politicalParty: "Partido X",
          socialMedia: { instagram: "@joao" },
          observations: "Observação teste",
          sourceOrigin: "IntegraSac"
        })
      );
    });

    it("should strip CPF formatting before saving", async () => {
      const contact = createMockContact();
      mockedFindOne.mockResolvedValue(contact);

      await UpdateContactService({
        contactData: { cpf: "529.982.247-25" },
        contactId: "1",
        companyId: 1
      });

      expect(contact.update).toHaveBeenCalledWith(
        expect.objectContaining({ cpf: "52998224725" })
      );
    });

    it("should strip CEP formatting before saving", async () => {
      const contact = createMockContact();
      mockedFindOne.mockResolvedValue(contact);

      await UpdateContactService({
        contactData: { cep: "01001-000", latitude: -23.55, longitude: -46.63 },
        contactId: "1",
        companyId: 1
      });

      expect(contact.update).toHaveBeenCalledWith(
        expect.objectContaining({ cep: "01001000" })
      );
    });
  });
});
