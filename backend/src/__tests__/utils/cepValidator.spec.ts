import { isValidCEP, stripCEP } from "../../utils/cepValidator";

describe("cepValidator", () => {
  describe("stripCEP", () => {
    it("should remove dashes from formatted CEP", () => {
      expect(stripCEP("01001-000")).toBe("01001000");
    });

    it("should remove dots and dashes", () => {
      expect(stripCEP("01.001-000")).toBe("01001000");
    });

    it("should return digits unchanged when already stripped", () => {
      expect(stripCEP("12345678")).toBe("12345678");
    });

    it("should return empty string for non-numeric input", () => {
      expect(stripCEP("abcdefgh")).toBe("");
    });
  });

  describe("isValidCEP", () => {
    it("should return true for valid 8-digit CEP", () => {
      expect(isValidCEP("01001000")).toBe(true);
    });

    it("should return true for formatted CEP with dash", () => {
      expect(isValidCEP("01001-000")).toBe(true);
    });

    it("should return true for all zeros", () => {
      expect(isValidCEP("00000000")).toBe(true);
    });

    it("should return false for CEP with less than 8 digits", () => {
      expect(isValidCEP("1234567")).toBe(false);
    });

    it("should return false for CEP with more than 8 digits", () => {
      expect(isValidCEP("123456789")).toBe(false);
    });

    it("should return false for empty string", () => {
      expect(isValidCEP("")).toBe(false);
    });

    it("should return false for alphabetic string", () => {
      expect(isValidCEP("abcdefgh")).toBe(false);
    });

    it("should return false for mixed alphanumeric with less than 8 digits", () => {
      expect(isValidCEP("abc12345")).toBe(false);
    });
  });
});
