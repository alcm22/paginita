import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { TextoConMenciones } from "@/components/ui/texto-con-menciones";

describe("TextoConMenciones (menciones y hashtags)", () => {
  afterEach(() => {
    cleanup();
  });

  it("enlaza menciones @usuario al perfil y hashtags #etiqueta al buscador", () => {
    render(
      <p>
        <TextoConMenciones texto="Hola @Ana_1, mira #Paginita y #diseño_2026!" />
      </p>,
    );

    const mencion = screen.getByRole("link", { name: "@Ana_1" });
    expect(mencion).toHaveAttribute("href", "/perfil/ana_1");

    const hashtag1 = screen.getByRole("link", { name: "#Paginita" });
    expect(hashtag1).toHaveAttribute(
      "href",
      "/inicio?filtro=todos&q=%23Paginita",
    );

    const hashtag2 = screen.getByRole("link", { name: "#diseño_2026" });
    expect(hashtag2).toHaveAttribute(
      "href",
      "/inicio?filtro=todos&q=%23dise%C3%B1o_2026",
    );
  });

  it("no convierte correos ni anclas dentro de URLs", () => {
    render(
      <p>
        <TextoConMenciones texto="Escribe a correo@ejemplo.com o abre https://paginita.app/post#ancla" />
      </p>,
    );

    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
});