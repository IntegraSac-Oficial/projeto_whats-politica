/**
 * Unit tests for CreateContactService
 * Validates: Requirements 1.7, 1.8, 1.9, 3.1
 */

jest.mock("../../../models/Contact", () => ({
  __esModule: true,
  default: {
    findOne: jest.fn(),
    create: jest.fn()
  }
}));

jest.mock("../../../models/CompaniesSettings", () => ({
  __esModule: true,
  default: {
    findOne: jest.fn()
  }
}));

jest.mock("../../../models/ContactCustomField", () => ({
  __esModule: true,
  default: {
    create: jest.fn()
  }
}));

jest.mock("../../GeocodingService/GeocodingService", () => ({
  __esModule: true,
  triggerGeocodingForContact: jest.fn()
}));

import CreateContactService from "../CreateContactService";
import Contact from "../../../models/Contact";
import CompaniesSettings from "../../../models/CompaniesSettings";
import { triggerGeocodingForContact } from "../../GeocodingService/GeocodingService";

const mockedFindOne = Contact.findOne as jest.Mock;
const mockedCreate = (Contact.create as unknown) as jest.Mock;
const mockedSettingsFindOne = (CompaniesSettings.findOne as unknown) as jest.Mock;
const mockedTriggerGeocoding = triggerGeocodingForContact as jest.Mock;

function createMockContact(overrides: Record<string, any> = {}) {
  const data: Record<string, any> = {
    id: 1,
    companyId: 1,
    ...overrides
  };
  return {
    ...data,
    reload: jest.fn().mockResolvedValue(undefined)
  };
}

describe("CreateContactService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Default: no duplicate contact
    mockedFindOne.mockResolvedValue(null);
    // Default: company settings
    mockedSettingsFindOne.mockResolvedValue({ acceptAudioMessageContact: "enabled" });
    // Default: create returns a mock contact
    mockedCreate.mockImplementation((data: any) => {
      const contact = createMockContact(data);
      return Promise.resolve(contact);
    });
  });

  describe("CPF validation (Req 1.7)", () => {
    it("should throw AppError for invalid CPF", async () => {
      await expect(
        CreateContactService({
          name: "Test",
          number: "5511999999999",
          companyId: 1,
          cpf: "12345678901"
        })
      ).rejects.toMatchObject({ message: "CPF inválido", statusCode: 400 });
    });

    it("should throw AppError for CPF with all same digits", async () => {
      await expect(
        CreateContactService({
          name: "Test",
          number: "5511999999999",
          companyId: 1,
          cpf: "11111111111"
        })
      ).rejects.toMatchObject({ message: "CPF inválido", statusCode: 400 });
    });

    it("should accept valid CPF (529.982.247-25)", async () => {
      await expect(
        CreateContactService({
          name: "Test",
          number: "5511999999999",
          companyId: 1,
          cpf: "52998224725"
        })
      ).resolves.toBeDefined();
    });

    it("should skip CPF validation when cpf is empty string", async () => {
      await expect(
        CreateContactService({
          name: "Test",
          number: "5511999999999",
          companyId: 1,
          cpf: ""
        })
      ).resolves.toBeDefined();
    });

    it("should skip CPF validation when cpf is not provided", async () => {
      await expect(
        CreateContactService({
          name: "Test",
          number: "5511999999999",
          companyId: 1
        })
      ).resolves.toBeDefined();
    });
  });

  describe("CEP validation (Req 1.8)", () => {
    it("should throw AppError for CEP with letters", async () => {
      await expect(
        CreateContactService({
          name: "Test",
          number: "5511999999999",
          companyId: 1,
          cep: "0100100A"
        })
      ).rejects.toMatchObject({
        message: "CEP deve conter exatamente 8 dígitos numéricos",
        statusCode: 400
      });
    });

    it("should throw AppError for CEP with wrong length", async () => {
      await expect(
        CreateContactService({
          name: "Test",
          number: "5511999999999",
          companyId: 1,
          cep: "1234567"
        })
      ).rejects.toMatchObject({
        message: "CEP deve conter exatamente 8 dígitos numéricos",
        statusCode: 400
      });
    });

    it("should accept valid CEP with 8 digits", async () => {
      await expect(
        CreateContactService({
          name: "Test",
          number: "5511999999999",
          companyId: 1,
          cep: "01001000"
        })
      ).resolves.toBeDefined();
    });

    it("should accept CEP with formatting (strips non-digits)", async () => {
      await expect(
        CreateContactService({
          name: "Test",
          number: "5511999999999",
          companyId: 1,
          cep: "01001-000"
        })
      ).resolves.toBeDefined();
    });

    it("should skip CEP validation when cep is empty", async () => {
      await expect(
        CreateContactService({
          name: "Test",
          number: "5511999999999",
          companyId: 1,
          cep: ""
        })
      ).resolves.toBeDefined();
    });
  });

  describe("worksForPolitician validation (Req 1.9)", () => {
    it("should throw when worksForPolitician=true and functionRole is missing", async () => {
      await expect(
        CreateContactService({
          name: "Test",
          number: "5511999999999",
          companyId: 1,
          worksForPolitician: true
        })
      ).rejects.toMatchObject({
        message: "Campo 'Função' é obrigatório quando 'Trabalha para o político' está ativo",
        statusCode: 400
      });
    });

    it("should throw when worksForPolitician=true and functionRole is empty string", async () => {
      await expect(
        CreateContactService({
          name: "Test",
          number: "5511999999999",
          companyId: 1,
          worksForPolitician: true,
          functionRole: "  "
        })
      ).rejects.toMatchObject({
        message: "Campo 'Função' é obrigatório quando 'Trabalha para o político' está ativo",
        statusCode: 400
      });
    });

    it("should accept worksForPolitician=true with functionRole provided", async () => {
      await expect(
        CreateContactService({
          name: "Test",
          number: "5511999999999",
          companyId: 1,
          worksForPolitician: true,
          functionRole: "Assessor"
        })
      ).resolves.toBeDefined();
    });

    it("should accept worksForPolitician=false without functionRole", async () => {
      await expect(
        CreateContactService({
          name: "Test",
          number: "5511999999999",
          companyId: 1,
          worksForPolitician: false
        })
      ).resolves.toBeDefined();
    });
  });

  describe("Geocoding trigger (Req 3.1)", () => {
    it("should trigger geocoding when CEP present and no coordinates", async () => {
      await CreateContactService({
        name: "Test",
        number: "5511999999999",
        companyId: 1,
        cep: "01001000"
      });

      expect(mockedTriggerGeocoding).toHaveBeenCalledWith(1);
    });

    it("should NOT trigger geocoding when coordinates provided", async () => {
      await CreateContactService({
        name: "Test",
        number: "5511999999999",
        companyId: 1,
        cep: "01001000",
        latitude: -23.55,
        longitude: -46.63
      });

      expect(mockedTriggerGeocoding).not.toHaveBeenCalled();
    });

    it("should NOT trigger geocoding when no CEP provided", async () => {
      await CreateContactService({
        name: "Test",
        number: "5511999999999",
        companyId: 1
      });

      expect(mockedTriggerGeocoding).not.toHaveBeenCalled();
    });

    it("should NOT trigger geocoding when CEP is empty", async () => {
      await CreateContactService({
        name: "Test",
        number: "5511999999999",
        companyId: 1,
        cep: ""
      });

      expect(mockedTriggerGeocoding).not.toHaveBeenCalled();
    });
  });

  describe("New fields passed to Contact.create()", () => {
    it("should pass all new IntegraSac fields to Contact.create()", async () => {
      await CreateContactService({
        name: "João",
        number: "5511999999999",
        companyId: 1,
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
      });

      expect(mockedCreate).toHaveBeenCalledWith(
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
        }),
        expect.objectContaining({ include: ["extraInfo"] })
      );
    });

    it("should strip CPF formatting before saving", async () => {
      await CreateContactService({
        name: "Test",
        number: "5511999999999",
        companyId: 1,
        cpf: "529.982.247-25"
      });

      expect(mockedCreate).toHaveBeenCalledWith(
        expect.objectContaining({ cpf: "52998224725" }),
        expect.anything()
      );
    });

    it("should strip CEP formatting before saving", async () => {
      await CreateContactService({
        name: "Test",
        number: "5511999999999",
        companyId: 1,
        cep: "01001-000",
        latitude: -23.55,
        longitude: -46.63
      });

      expect(mockedCreate).toHaveBeenCalledWith(
        expect.objectContaining({ cep: "01001000" }),
        expect.anything()
      );
    });
  });
});
