/**
 * Unit tests for CreateOrUpdateContactService — CPF Identity Consolidation
 * Validates: Requirements 5.1, 5.2, 5.3, 5.4, 5.5, 5.6
 */

// Mock Socket.IO
const mockEmit = jest.fn();
const mockOf = jest.fn().mockReturnValue({ emit: mockEmit });
jest.mock("../../../libs/socket", () => ({
  getIO: jest.fn().mockReturnValue({ of: mockOf })
}));

// Mock Contact model
const mockContactSave = jest.fn().mockResolvedValue(undefined);
const mockContactReload = jest.fn().mockResolvedValue(undefined);
const mockContactUpdate = jest.fn().mockResolvedValue(undefined);

jest.mock("../../../models/Contact", () => {
  const mockFindOrCreate = jest.fn();
  const mockFindOne = jest.fn();
  const mockCreate = jest.fn();
  return {
    __esModule: true,
    default: {
      findOrCreate: mockFindOrCreate,
      findOne: mockFindOne,
      create: mockCreate
    }
  };
});

jest.mock("../../../models/Ticket", () => ({
  __esModule: true,
  default: {
    update: jest.fn().mockResolvedValue([0])
  }
}));

jest.mock("../../../models/CompaniesSettings", () => ({
  __esModule: true,
  default: {
    findOne: jest.fn().mockResolvedValue({ acceptAudioMessageContact: "enabled" })
  }
}));

jest.mock("../../../models/ContactCustomField", () => ({
  __esModule: true,
  default: {}
}));

// Mock fs, axios, Sentry to prevent side effects
jest.mock("fs", () => ({
  existsSync: jest.fn().mockReturnValue(false),
  mkdirSync: jest.fn(),
  chmodSync: jest.fn(),
  writeFileSync: jest.fn(),
  unlinkSync: jest.fn()
}));

jest.mock("axios", () => ({
  get: jest.fn().mockResolvedValue({ data: Buffer.from("") })
}));

jest.mock("@sentry/node", () => ({
  captureException: jest.fn()
}));

jest.mock("../../../utils/logger", () => ({
  __esModule: true,
  default: {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    debug: jest.fn()
  }
}));

import CreateOrUpdateContactService from "../CreateOrUpdateContactService";
import Contact from "../../../models/Contact";
import Ticket from "../../../models/Ticket";
import logger from "../../../utils/logger";

function createMockContact(overrides: Record<string, any> = {}) {
  const data: Record<string, any> = {
    id: 1,
    name: "Test Contact",
    number: "5511999999999",
    email: "",
    isGroup: false,
    companyId: 1,
    channel: "whatsapp",
    cpf: null,
    profilePicUrl: "",
    remoteJid: "5511999999999@s.whatsapp.net",
    whatsappId: 1,
    lid: null,
    ...overrides
  };
  return {
    ...data,
    save: mockContactSave,
    reload: mockContactReload,
    update: mockContactUpdate,
    getDataValue: (key: string) => data[key] ?? null
  };
}

const mockedFindOrCreate = Contact.findOrCreate as jest.Mock;
const mockedFindOne = Contact.findOne as jest.Mock;
const mockedCreate = Contact.create as jest.Mock;
const mockedTicketUpdate = Ticket.update as jest.Mock;

describe("CreateOrUpdateContactService — CPF Identity Consolidation", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockEmit.mockClear();
    mockOf.mockClear().mockReturnValue({ emit: mockEmit });
    mockContactSave.mockClear().mockResolvedValue(undefined);
    mockContactReload.mockClear().mockResolvedValue(undefined);
    mockContactUpdate.mockClear().mockResolvedValue(undefined);
    mockedTicketUpdate.mockResolvedValue([0]);
  });

  describe("Req 5.1/5.3: Primary matching by phone (existing behavior preserved)", () => {
    it("should update existing contact when phone matches (merge by phone)", async () => {
      const existingContact = createMockContact({ id: 10, name: "Old Name" });
      mockedFindOrCreate.mockResolvedValue([existingContact, false]);
      // No CPF-based findOne needed since no cpf provided
      mockedFindOne.mockResolvedValue(null);

      const result = await CreateOrUpdateContactService({
        name: "New Name",
        number: "5511999999999",
        isGroup: false,
        companyId: 1,
        channel: "whatsapp",
        wbot: { id: 1, profilePictureUrl: jest.fn().mockRejectedValue(new Error("not-authorized")) }
      });

      expect(result).toBeDefined();
      expect(result.id).toBe(10);
      // Should emit contact update, not conflict
      expect(mockEmit).toHaveBeenCalledWith(
        "company-1-contact",
        expect.objectContaining({ action: "update" })
      );
      expect(mockEmit).not.toHaveBeenCalledWith(
        "company-1-contact-conflict",
        expect.anything()
      );
    });
  });

  describe("Req 5.2/5.4: Secondary matching by CPF with different phone → conflict", () => {
    it("should emit contact-conflict when CPF matches existing contact with different phone", async () => {
      // New contact created by phone (no existing phone match)
      const newContact = createMockContact({
        id: 20,
        number: "5511888888888",
        cpf: null
      });
      mockedFindOrCreate.mockResolvedValue([newContact, true]);

      // Existing contact with same CPF but different phone
      const existingCpfContact = createMockContact({
        id: 5,
        number: "5511777777777",
        name: "Existing CPF Contact",
        cpf: "52998224725"
      });

      // First findOne call is for CPF matching
      mockedFindOne.mockResolvedValueOnce(existingCpfContact);

      await CreateOrUpdateContactService({
        name: "New Contact",
        number: "5511888888888",
        isGroup: false,
        companyId: 1,
        cpf: "52998224725",
        channel: "whatsapp",
        wbot: { id: 1, profilePictureUrl: jest.fn().mockRejectedValue(new Error("not-authorized")) }
      });

      // Should emit conflict event
      expect(mockEmit).toHaveBeenCalledWith(
        "company-1-contact-conflict",
        expect.objectContaining({
          action: "cpf-conflict",
          existingContact: expect.objectContaining({
            id: 5,
            number: "5511777777777",
            cpf: "52998224725"
          }),
          newContact: expect.objectContaining({
            id: 20,
            number: "5511888888888",
            cpf: "52998224725"
          })
        })
      );

      // Should log the conflict
      expect(logger.info).toHaveBeenCalledWith(
        expect.objectContaining({ event: "contact-cpf-conflict" }),
        expect.stringContaining("CPF conflict detected")
      );
    });

    it("should NOT merge automatically when CPF conflict is detected", async () => {
      const newContact = createMockContact({
        id: 20,
        number: "5511888888888",
        cpf: null
      });
      mockedFindOrCreate.mockResolvedValue([newContact, true]);

      const existingCpfContact = createMockContact({
        id: 5,
        number: "5511777777777",
        cpf: "52998224725"
      });
      mockedFindOne.mockResolvedValueOnce(existingCpfContact);

      await CreateOrUpdateContactService({
        name: "New Contact",
        number: "5511888888888",
        isGroup: false,
        companyId: 1,
        cpf: "52998224725",
        channel: "whatsapp",
        wbot: { id: 1, profilePictureUrl: jest.fn().mockRejectedValue(new Error("not-authorized")) }
      });

      // Tickets should NOT be reassigned during conflict
      expect(mockedTicketUpdate).not.toHaveBeenCalled();
    });
  });

  describe("Req 5.5: Logging merge and conflict operations", () => {
    it("should log when CPF is assigned to a contact for the first time", async () => {
      const newContact = createMockContact({
        id: 30,
        number: "5511999999999",
        cpf: null
      });
      mockedFindOrCreate.mockResolvedValue([newContact, true]);
      // No existing contact with this CPF
      mockedFindOne.mockResolvedValueOnce(null);

      await CreateOrUpdateContactService({
        name: "Test",
        number: "5511999999999",
        isGroup: false,
        companyId: 1,
        cpf: "52998224725",
        channel: "whatsapp",
        wbot: { id: 1, profilePictureUrl: jest.fn().mockRejectedValue(new Error("not-authorized")) }
      });

      expect(logger.info).toHaveBeenCalledWith(
        expect.objectContaining({ event: "contact-cpf-assigned" }),
        expect.stringContaining("CPF 52998224725 assigned")
      );
    });

    it("should log warning when CPF consolidation encounters an error", async () => {
      const newContact = createMockContact({
        id: 30,
        number: "5511999999999",
        cpf: null
      });
      mockedFindOrCreate.mockResolvedValue([newContact, true]);
      // Simulate DB error during CPF lookup
      mockedFindOne.mockRejectedValueOnce(new Error("DB connection lost"));

      // Should NOT throw — CPF consolidation errors are non-blocking
      const result = await CreateOrUpdateContactService({
        name: "Test",
        number: "5511999999999",
        isGroup: false,
        companyId: 1,
        cpf: "52998224725",
        channel: "whatsapp",
        wbot: { id: 1, profilePictureUrl: jest.fn().mockRejectedValue(new Error("not-authorized")) }
      });

      expect(result).toBeDefined();
      expect(logger.warn).toHaveBeenCalledWith(
        expect.objectContaining({ event: "contact-cpf-consolidation-error" }),
        expect.stringContaining("CPF consolidation error")
      );
    });
  });

  describe("Req 5.6: Preserve ticket history during merge", () => {
    it("should reassign tickets when merging contacts by CPF with same phone", async () => {
      // Contact found by phone (existing)
      const duplicateContact = createMockContact({
        id: 40,
        number: "5511999999999",
        cpf: null,
        email: "new@test.com"
      });
      mockedFindOrCreate.mockResolvedValue([duplicateContact, false]);

      // Existing contact with same CPF AND same phone (but different record)
      const primaryContact = createMockContact({
        id: 10,
        number: "5511999999999",
        cpf: "52998224725",
        email: ""
      });
      mockedFindOne.mockResolvedValueOnce(primaryContact);
      mockedTicketUpdate.mockResolvedValue([3]); // 3 tickets reassigned

      await CreateOrUpdateContactService({
        name: "Test",
        number: "5511999999999",
        isGroup: false,
        companyId: 1,
        cpf: "52998224725",
        channel: "whatsapp",
        wbot: { id: 1, profilePictureUrl: jest.fn().mockRejectedValue(new Error("not-authorized")) }
      });

      // Tickets should be reassigned from duplicate to primary
      expect(mockedTicketUpdate).toHaveBeenCalledWith(
        { contactId: 10 },
        { where: { contactId: 40 } }
      );

      // Should log the merge with ticket count
      expect(logger.info).toHaveBeenCalledWith(
        expect.objectContaining({
          event: "contact-cpf-merge",
          ticketsReassigned: 3
        }),
        expect.stringContaining("reassigned 3 tickets")
      );
    });
  });

  describe("CPF edge cases", () => {
    it("should skip CPF consolidation when cpf is empty string", async () => {
      const contact = createMockContact({ id: 50 });
      mockedFindOrCreate.mockResolvedValue([contact, true]);

      await CreateOrUpdateContactService({
        name: "Test",
        number: "5511999999999",
        isGroup: false,
        companyId: 1,
        cpf: "",
        channel: "whatsapp",
        wbot: { id: 1, profilePictureUrl: jest.fn().mockRejectedValue(new Error("not-authorized")) }
      });

      // findOne should NOT be called for CPF matching when cpf is empty
      // (findOne may be called for other reasons, but not for CPF)
      expect(mockEmit).not.toHaveBeenCalledWith(
        "company-1-contact-conflict",
        expect.anything()
      );
    });

    it("should skip CPF consolidation when cpf is not provided", async () => {
      const contact = createMockContact({ id: 50 });
      mockedFindOrCreate.mockResolvedValue([contact, true]);

      await CreateOrUpdateContactService({
        name: "Test",
        number: "5511999999999",
        isGroup: false,
        companyId: 1,
        channel: "whatsapp",
        wbot: { id: 1, profilePictureUrl: jest.fn().mockRejectedValue(new Error("not-authorized")) }
      });

      expect(mockEmit).not.toHaveBeenCalledWith(
        "company-1-contact-conflict",
        expect.anything()
      );
    });

    it("should skip CPF consolidation for group contacts", async () => {
      const groupContact = createMockContact({
        id: 60,
        isGroup: true,
        number: "120363000000000000"
      });
      mockedFindOrCreate.mockResolvedValue([groupContact, true]);

      await CreateOrUpdateContactService({
        name: "Test Group",
        number: "120363000000000000",
        isGroup: true,
        companyId: 1,
        cpf: "52998224725",
        channel: "whatsapp",
        wbot: { id: 1, profilePictureUrl: jest.fn().mockRejectedValue(new Error("not-authorized")) }
      });

      // Should not emit conflict for groups
      expect(mockEmit).not.toHaveBeenCalledWith(
        "company-1-contact-conflict",
        expect.anything()
      );
    });

    it("should skip CPF consolidation for CPF with invalid length", async () => {
      const contact = createMockContact({ id: 70 });
      mockedFindOrCreate.mockResolvedValue([contact, true]);

      await CreateOrUpdateContactService({
        name: "Test",
        number: "5511999999999",
        isGroup: false,
        companyId: 1,
        cpf: "12345", // too short
        channel: "whatsapp",
        wbot: { id: 1, profilePictureUrl: jest.fn().mockRejectedValue(new Error("not-authorized")) }
      });

      expect(mockEmit).not.toHaveBeenCalledWith(
        "company-1-contact-conflict",
        expect.anything()
      );
    });

    it("should strip CPF formatting before matching", async () => {
      const contact = createMockContact({
        id: 80,
        number: "5511999999999",
        cpf: null
      });
      mockedFindOrCreate.mockResolvedValue([contact, true]);
      mockedFindOne.mockResolvedValueOnce(null);

      await CreateOrUpdateContactService({
        name: "Test",
        number: "5511999999999",
        isGroup: false,
        companyId: 1,
        cpf: "529.982.247-25", // formatted
        channel: "whatsapp",
        wbot: { id: 1, profilePictureUrl: jest.fn().mockRejectedValue(new Error("not-authorized")) }
      });

      // Should have searched with stripped CPF
      expect(mockedFindOne).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { cpf: "52998224725", companyId: 1 }
        })
      );
    });
  });
});
