import { describe, expect, it } from "vitest";
import { enlaceProgramaVerificado, universidadesDeCarrera, UNIVERSIDADES } from "./universidades";

describe("verified official program links", () => {
  it("matches the exact recommended career and its verified program", () => {
    const matches = universidadesDeCarrera("Ingeniería en sistemas / informática");
    const eafit = matches.find((m) => m.u.id === "eafit");
    expect(eafit?.enlaces).toEqual([expect.objectContaining({ programa: "Ingeniería de Sistemas", url: "https://www.eafit.edu.co/pregrados/escuela-ciencias-aplicadas-ingenieria/ingenieria-sistemas" })]);
    expect(universidadesDeCarrera("Carrera inexistente")).toEqual([]);
  });
  it("never treats a homepage, external domain or unverified link as a program", () => {
    const u = UNIVERSIDADES.universidades.find((u) => u.id === "eafit")!;
    const e = { programa: "Psicología", url: "https://www.eafit.edu.co/pregrado-psicologia", fuente: "https://www.eafit.edu.co/pregrado-psicologia", verificado_el: "2026-12-17", tipo: "programa" };
    expect(enlaceProgramaVerificado(e, u)).toBe(true);
    expect(enlaceProgramaVerificado({ ...e, url: "https://www.eafit.edu.co/" }, u)).toBe(false);
    expect(enlaceProgramaVerificado({ ...e, verificado_el: "" }, u)).toBe(false);
    expect(enlaceProgramaVerificado({ ...e, url: "https://www.eafit.edu.co.evil.com/programa" }, u)).toBe(false);
    expect(enlaceProgramaVerificado({ ...e, url: "javascript:alert(1)" }, u)).toBe(false);
  });
});
