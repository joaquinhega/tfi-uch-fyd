import { useCallback, useEffect, useState } from "react";
import { llamar } from "../api.js";
import { formatoFecha, formatoMoneda } from "../formato.js";
import { Boton, Mensaje, Panel, Seccion } from "../componentes/ui.jsx";

const EVENTOS = {
  GENESIS: "Inicio de la cadena",
  CUENTA_REGISTRADA: "Cuenta registrada",
  CUENTA_ACTIVADA: "Cuenta activada",
  CUENTA_DESACTIVADA: "Cuenta desactivada",
  PEDIDO_ACEPTADO: "Pedido aceptado",
  PEDIDO_RECHAZADO: "Pedido rechazado",
};

const SELLOS = {
  alterado: { texto: "Alterado", estilo: "bg-error-suave text-error" },
  roto: { texto: "Cadena rota", estilo: "bg-espera-suave text-espera" },
};

function resumen(bloque) {
  const d = bloque.datos ?? {};
  if (bloque.tipo === "PEDIDO_ACEPTADO") return `${d.usuario ?? ""}, ${formatoMoneda(d.total)}`;
  if (bloque.tipo === "PEDIDO_RECHAZADO") return d.motivo ?? "";
  return d.email ?? Object.values(d).filter((v) => typeof v === "string").slice(0, 2).join(", ");
}

function Sello({ tipo }) {
  const { texto, estilo } = SELLOS[tipo];
  return (
    <span className={`ml-2 inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ${estilo}`}>
      <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
      {texto}
    </span>
  );
}

function Hash({ valor }) {
  return <span className="font-mono text-xs text-tenue" title={valor}>{valor?.slice(0, 12)}</span>;
}

// Hash guardado en la base contra el que debería tener según la verificación
function Comparacion({ encontrado, esperado, etiqueta }) {
  return (
    <div className="space-y-0.5 font-mono text-xs">
      <div className="text-error" title={encontrado}>✗ {encontrado?.slice(0, 12)} <span className="font-sans text-tenue">guardado</span></div>
      <div className="text-ok" title={esperado}>✓ {esperado?.slice(0, 12)} <span className="font-sans text-tenue">{etiqueta}</span></div>
    </div>
  );
}

export default function Auditoria({ sesion }) {
  const [bloques, setBloques] = useState([]);
  const [verificacion, setVerificacion] = useState(null);
  const [verificando, setVerificando] = useState(false);
  const [error, setError] = useState("");

  const cargar = useCallback(async () => {
    setError("");
    try {
      const { datos } = await llamar("GET", "/auditoria/bloques?limite=50", { token: sesion.token });
      setBloques([...datos].sort((a, b) => b.indice - a.indice));
    } catch (e) {
      setError(e.status === 0 ? "" : e.message);
    }
  }, [sesion.token]);

  async function verificar() {
    setVerificando(true);
    setVerificacion(null);
    try {
      const { datos } = await llamar("GET", "/auditoria/verificacion", { token: sesion.token });
      setVerificacion(datos);
      cargar();
    } catch (e) {
      if (e.status !== 0) setError(e.message);
    } finally {
      setVerificando(false);
    }
  }

  // Al abrir la sección se verifica la cadena completa
  useEffect(() => { verificar(); }, [cargar]); // eslint-disable-line react-hooks/exhaustive-deps

  const invalido = verificacion?.primer_bloque_invalido ?? null;

  return (
    <Seccion
      titulo="Auditoría"
      acciones={
        <>
          <Boton variante="secundario" onClick={cargar}>Actualizar</Boton>
          <Boton onClick={verificar} disabled={verificando}>{verificando ? "Verificando..." : "Verificar cadena"}</Boton>
        </>
      }
    >
      <Mensaje>{error}</Mensaje>
      {verificacion && (
        verificacion.valida
          ? <Mensaje tipo="ok">Cadena válida ({verificacion.bloques_verificados} bloques).</Mensaje>
          : <Mensaje tipo="error">Cadena alterada en el bloque #{invalido}. {verificacion.motivo}</Mensaje>
      )}

      <Panel>
        <table className="tabla">
          <thead>
            <tr>
              <th>Bloque</th>
              <th>Fecha</th>
              <th>Evento</th>
              <th>Detalle</th>
              <th>Hash</th>
              <th>Hash anterior</th>
            </tr>
          </thead>
          <tbody>
            {bloques.length === 0 && !error && (
              <tr><td colSpan={6} className="text-tenue">Sin bloques.</td></tr>
            )}
            {bloques.map((b) => {
              const alterado = invalido !== null && b.indice === invalido;
              const roto = invalido !== null && b.indice > invalido;
              const comparar = (campo) => alterado && verificacion?.campo === campo;
              return (
                <tr key={b.indice} className={alterado ? "bg-error-suave" : roto ? "bg-espera-suave/40" : ""}>
                  <td className="whitespace-nowrap font-medium">
                    #{b.indice}
                    {alterado && <Sello tipo="alterado" />}
                    {roto && <Sello tipo="roto" />}
                  </td>
                  <td className="whitespace-nowrap text-tenue">{formatoFecha(b.ts)}</td>
                  <td>
                    {EVENTOS[b.tipo] ?? b.tipo}
                    <div className="text-xs text-tenue">desde {b.servicio}</div>
                  </td>
                  <td className="max-w-56 truncate text-tenue" title={JSON.stringify(b.datos)}>{resumen(b)}</td>
                  <td>
                    {comparar("hash")
                      ? <Comparacion encontrado={verificacion.hash_encontrado} esperado={verificacion.hash_esperado} etiqueta="recalculado" />
                      : <Hash valor={b.hash} />}
                  </td>
                  <td>
                    {comparar("hash_anterior")
                      ? <Comparacion encontrado={verificacion.hash_encontrado} esperado={verificacion.hash_esperado} etiqueta="del bloque anterior" />
                      : <Hash valor={b.hash_anterior} />}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Panel>
    </Seccion>
  );
}
