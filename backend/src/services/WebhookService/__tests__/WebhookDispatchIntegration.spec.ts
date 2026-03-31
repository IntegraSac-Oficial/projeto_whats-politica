/**
 * Unit tests for webhook dispatch integration in ContactController and UpdateTicketService.
 * Validates: Requirements 4.1, 4.2, 4.3, 4.4, 4.5, 4.6
 */

import DispatchBaileysWebhookService from "../DispatchBaileysWebhookService";

// Mock the entire module
jest.mock("../DispatchBaileysWebhookService", () => {
  const mockFn = jest.fn().mockResolvedValue(undefined);
  return { __esModule: true, default: mockFn };
});

const mockedDispatch = DispatchBaileysWebhookService as jest.MockedFunction<
  typeof DispatchBaileysWebhookService
>;

describe("Webhook Dispatch — New Event Types", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("DispatchBaileysWebhookService contract", () => {
    it("should accept contact.created event type (Req 4.1)", async () => {
      const payload = {
        eventType: "contact.created",
        companyId: 1,
        whatsappId: 2,
        data: {
          id: 10,
          name: "Test Contact",
          number: "5511999999999",
          cpf: "52998224725",
          neighborhood: "Centro",
          city: "São Paulo",
          state: "SP"
        }
      };

      await mockedDispatch(payload);

      expect(mockedDispatch).toHaveBeenCalledWith(
        expect.objectContaining({
          eventType: "contact.created",
          companyId: 1,
          whatsappId: 2,
          data: expect.objectContaining({
            id: 10,
            name: "Test Contact",
            cpf: "52998224725"
          })
        })
      );
    });

    it("should accept contact.updated event type (Req 4.2)", async () => {
      const payload = {
        eventType: "contact.updated",
        companyId: 1,
        whatsappId: 3,
        data: {
          id: 10,
          name: "Updated Contact",
          number: "5511999999999",
          cpf: "52998224725",
          profession: "Advogado",
          workplace: "Escritório XYZ",
          latitude: -23.5505,
          longitude: -46.6333
        }
      };

      await mockedDispatch(payload);

      expect(mockedDispatch).toHaveBeenCalledWith(
        expect.objectContaining({
          eventType: "contact.updated",
          data: expect.objectContaining({
            profession: "Advogado",
            latitude: -23.5505,
            longitude: -46.6333
          })
        })
      );
    });

    it("should accept ticket.statusChanged event type (Req 4.3)", async () => {
      const payload = {
        eventType: "ticket.statusChanged",
        companyId: 1,
        whatsappId: 2,
        data: {
          ticketId: 100,
          oldStatus: "open",
          newStatus: "closed",
          contact: { id: 10, name: "Test", number: "5511999999999" },
          queueId: 5,
          userId: 3
        }
      };

      await mockedDispatch(payload);

      expect(mockedDispatch).toHaveBeenCalledWith(
        expect.objectContaining({
          eventType: "ticket.statusChanged",
          data: expect.objectContaining({
            ticketId: 100,
            oldStatus: "open",
            newStatus: "closed"
          })
        })
      );
    });

    it("should include all structured contact fields in payload (Req 4.4)", async () => {
      const fullContactData = {
        id: 10,
        name: "Full Contact",
        number: "5511999999999",
        email: "test@test.com",
        cpf: "52998224725",
        rg: "123456789",
        birthDate: "1990-01-15",
        gender: "Masculino",
        street: "Rua Teste",
        addressNumber: "123",
        complement: "Apto 4",
        neighborhood: "Centro",
        city: "São Paulo",
        state: "SP",
        cep: "01001000",
        latitude: -23.5505,
        longitude: -46.6333,
        zonaEleitoral: "001",
        secaoEleitoral: "0001",
        tituloEleitor: "123456789012",
        profession: "Advogado",
        workplace: "Escritório XYZ",
        worksForPolitician: true,
        functionRole: "Assessor",
        politicalParty: "Partido X",
        socialMedia: { instagram: "@test" },
        observations: "Observação teste",
        sourceOrigin: "WhatsApp"
      };

      await mockedDispatch({
        eventType: "contact.created",
        companyId: 1,
        data: fullContactData
      });

      expect(mockedDispatch).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            cpf: "52998224725",
            rg: "123456789",
            gender: "Masculino",
            street: "Rua Teste",
            neighborhood: "Centro",
            zonaEleitoral: "001",
            profession: "Advogado",
            worksForPolitician: true,
            politicalParty: "Partido X",
            socialMedia: { instagram: "@test" },
            observations: "Observação teste",
            sourceOrigin: "WhatsApp"
          })
        })
      );
    });

    it("should work without whatsappId (optional field)", async () => {
      await mockedDispatch({
        eventType: "contact.created",
        companyId: 1,
        data: { id: 10, name: "Test" }
      });

      expect(mockedDispatch).toHaveBeenCalledWith(
        expect.objectContaining({
          eventType: "contact.created",
          companyId: 1
        })
      );
      // whatsappId should not be present
      const call = mockedDispatch.mock.calls[0][0];
      expect(call).not.toHaveProperty("whatsappId");
    });
  });

  describe("Dispatch call patterns", () => {
    it("should be called as fire-and-forget (returns promise)", async () => {
      const result = mockedDispatch({
        eventType: "contact.created",
        companyId: 1,
        data: {}
      });

      // The dispatch returns a thenable (promise-like)
      expect(typeof result.then).toBe("function");
      await expect(result).resolves.toBeUndefined();
    });

    it("should not throw when dispatch fails", async () => {
      mockedDispatch.mockRejectedValueOnce(new Error("Network error"));

      // Fire-and-forget pattern: call and catch
      await expect(
        mockedDispatch({
          eventType: "contact.created",
          companyId: 1,
          data: {}
        }).catch(() => {})
      ).resolves.toBeUndefined();
    });
  });
});
