import { isValidCPF, formatCPF, stripCPF } from "../../utils/cpfValidator";

describe("cpfValidator", () => {
  describe("stripCPF", () => {
    it("removes dots and dash from formatted CPF", () => {
      expect(stripCPF("529.982.247-25")).toBe("52998224725");
    });

    it("returns digits unchanged when already stripped", () => {
      expect(stripCPF("52998224725")).toBe("52998224725");
    });

    it("removes any non-digit characters", () => {
      expect(stripCPF("529 982 247 25")).toBe("52998224725");
    });
  });

  describe("formatCPF", () => {
    it("formats 11 digits as XXX.XXX.XXX-XX", () => {
      expect(formatCPF("52998224725")).toBe("529.982.247-25");
    });

    it("formats already formatted CPF (strips first)", () => {
      expect(formatCPF("529.982.247-25")).toBe("529.982.247-25");
    });
  });

  describe("isValidCPF", () => {
    // Known valid CPFs
    it.each([
      "529.982.247-25",
      "52998224725",
      "111.444.777-35",
      "11144477735",
      "935.411.347-80",
    ])("returns true for valid CPF: %s", (cpf) => {
      expect(isValidCPF(cpf)).toBe(true);
    });

    // All digits equal — must be rejected
    it.each([
      "000.000.000-00",
      "111.111.111-11",
      "222.222.222-22",
      "333.333.333-33",
      "444.444.444-44",
      "555.555.555-55",
      "666.666.666-66",
      "777.777.777-77",
      "888.888.888-88",
      "999.999.999-99",
    ])("returns false for all-same-digit CPF: %s", (cpf) => {
      expect(isValidCPF(cpf)).toBe(false);
    });

    // Wrong check digits
    it("returns false when first check digit is wrong", () => {
      expect(isValidCPF("529.982.247-35")).toBe(false);
    });

    it("returns false when second check digit is wrong", () => {
      expect(isValidCPF("529.982.247-26")).toBe(false);
    });

    // Wrong length
    it("returns false for string with fewer than 11 digits", () => {
      expect(isValidCPF("1234567890")).toBe(false);
    });

    it("returns false for string with more than 11 digits", () => {
      expect(isValidCPF("123456789012")).toBe(false);
    });

    // Non-numeric
    it("returns false for empty string", () => {
      expect(isValidCPF("")).toBe(false);
    });

    it("returns false for alphabetic string", () => {
      expect(isValidCPF("abcdefghijk")).toBe(false);
    });
  });
});
