import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ArchiveGalleryClient } from "@/components/Archive/ArchiveGalleryClient";
import { EditorialPlate } from "@/components/EditorialPlate/EditorialPlate";
import { SectionHistory } from "@/components/SectionHistory/SectionHistory";
import { listArchiveRecords } from "@/domain/catalog";

const SVG_COMMAND_ARITY: Record<string, number> = {
  M: 2,
  L: 2,
  T: 2,
  H: 1,
  V: 1,
  C: 6,
  S: 4,
  Q: 4,
  A: 7,
  Z: 0,
};

function assertValidSvgPathD(d: string): void {
  const tokens = d.match(/[a-zA-Z]|[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/g);
  expect(tokens, `Empty or invalid SVG path d="${d}"`).not.toBeNull();

  let currentCmd = "";
  let argCount = 0;

  for (const token of tokens!) {
    if (/^[a-zA-Z]$/.test(token)) {
      if (currentCmd) {
        const expectedArity = SVG_COMMAND_ARITY[currentCmd.toUpperCase()];
        expect(expectedArity, `Unknown SVG command "${currentCmd}" in "${d}"`).toBeDefined();
        if (expectedArity === 0) {
          expect(argCount, `Unexpected args for ${currentCmd} in "${d}"`).toBe(0);
        } else {
          expect(
            argCount > 0 && argCount % expectedArity === 0,
            `Invalid coordinate count (${argCount}) for SVG command "${currentCmd}" in "${d}"`,
          ).toBe(true);
        }
      }
      currentCmd = token;
      argCount = 0;
    } else {
      expect(currentCmd, `Coordinate "${token}" without preceding SVG command in "${d}"`).not.toBe("");
      argCount += 1;
    }
  }

  if (currentCmd) {
    const expectedArity = SVG_COMMAND_ARITY[currentCmd.toUpperCase()];
    expect(expectedArity, `Unknown SVG command "${currentCmd}" in "${d}"`).toBeDefined();
    if (expectedArity === 0) {
      expect(argCount, `Unexpected args for ${currentCmd} in "${d}"`).toBe(0);
    } else {
      expect(
        argCount > 0 && argCount % expectedArity === 0,
        `Invalid trailing coordinate count (${argCount}) for SVG command "${currentCmd}" in "${d}"`,
      ).toBe(true);
    }
  }
}

describe("M2/M3 gate regression tests", () => {
  afterEach(() => {
    window.history.replaceState(null, "", "/");
  });

  it("EditorialPlate always displays 'Representação editorial' alongside badgeText='2016'", () => {
    render(
      <EditorialPlate
        media={{
          kind: "editorial-representation",
          motif: "tipografico",
          palette: "pop",
          code: "05 JUL 2016",
          headline: "INSPIRA - BONITO MS",
          note: "Registro documental da playlist de 5 de julho de 2016.",
        }}
        alt="Playlist INSPIRA - BONITO MS"
        badgeText="2016"
      />,
    );

    expect(screen.getByText("Representação editorial")).toBeInTheDocument();
    expect(screen.getByText("2016")).toBeInTheDocument();
  });

  it("SectionHistory renders valid SVG M/C/S path commands without malformed S segments", () => {
    const { container } = render(<SectionHistory />);
    const paths = [...container.querySelectorAll("svg path")];
    expect(paths.length).toBeGreaterThan(0);

    for (const pathEl of paths) {
      const d = pathEl.getAttribute("d") ?? "";
      assertValidSvgPathD(d);
    }
  });

  it("EditorialPlate motifs all render valid SVG path commands", () => {
    const motifs = [
      "correntezas",
      "tipografico",
      "cartaz-historico",
      "rede-nos",
      "territorio",
    ] as const;

    for (const motif of motifs) {
      const { container, unmount } = render(
        <EditorialPlate
          media={{
            kind: "editorial-representation",
            motif,
            palette: "base",
            code: "TEST",
            headline: motif,
            note: motif,
          }}
          alt={motif}
        />,
      );
      const paths = [...container.querySelectorAll("svg path")];
      for (const pathEl of paths) {
        assertValidSvgPathD(pathEl.getAttribute("d") ?? "");
      }
      unmount();
    }
  });

  it("ArchiveGalleryClient ignores invalid ?projeto=invalido&ano=invalido query params and shows full archive", async () => {
    const totalCount = listArchiveRecords().items.length;
    window.history.replaceState(
      null,
      "",
      "/arquivo-vivo/?projeto=invalido&ano=invalido",
    );

    render(<ArchiveGalleryClient />);

    await waitFor(() => {
      const status = screen.getByRole("status");
      expect(status).toHaveTextContent(
        new RegExp(`Exibindo \\d+ de ${totalCount} registros`),
      );
    });

    expect(
      screen.queryByText(/Nenhum registro encontrado/i),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Limpar filtros/i }),
    ).not.toBeInTheDocument();
    expect(
      (document.getElementById("archive-filter-project") as HTMLSelectElement)
        .value,
    ).toBe("");
    expect(
      (document.getElementById("archive-filter-year") as HTMLSelectElement)
        .value,
    ).toBe("");
  });
});
