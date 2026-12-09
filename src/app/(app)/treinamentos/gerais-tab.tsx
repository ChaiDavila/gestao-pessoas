"use client";

import { useActionState, useEffect, useState } from "react";
import Link from "next/link";
import { ChevronRight, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/native-select";
import { PainelAdicionar } from "@/components/painel-adicionar";
import { BotaoRemover } from "@/components/botao-remover";
import { formatarData } from "@/lib/date";
import { formatarMoeda } from "@/lib/formatacao";
import type { ParticipacaoItem, TreinamentoItem } from "@/lib/data/treinamentos";
import { criarTreinamentoGeral, atualizarTreinamentoGeral, removerTreinamento } from "./actions";
import type { TreinamentoFormState } from "./actions";
import { SelecaoParticipantes } from "./selecao-participantes";

type Colaborador = { id: string; nome: string; setor_nome: string | null };

export function GeraisTab({
  treinamentos,
  categorias,
  colaboradoresAtivos,
  participacoesTodas,
}: {
  treinamentos: TreinamentoItem[];
  categorias: { id: string; nome: string }[];
  colaboradoresAtivos: Colaborador[];
  participacoesTodas: ParticipacaoItem[];
}) {
  // Busca pelo nome do treinamento (a busca do topo da tela é por nome de colaborador).
  const [buscaTreinamento, setBuscaTreinamento] = useState("");
  const termo = normalizar(buscaTreinamento.trim());
  const treinamentosVisiveis = termo
    ? treinamentos.filter((t) => normalizar(t.nome).includes(termo))
    : treinamentos;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={buscaTreinamento}
            onChange={(e) => setBuscaTreinamento(e.target.value)}
            placeholder="Buscar treinamento (ex.: green belt)"
            className="pl-8"
            aria-label="Buscar treinamento pelo nome"
          />
        </div>
        {termo && (
          <span className="text-xs text-muted-foreground">
            {treinamentosVisiveis.length} de {treinamentos.length} treinamento(s)
          </span>
        )}
      </div>

      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-2 font-medium">Nome</th>
              <th className="px-4 py-2 font-medium">Categoria</th>
              <th className="px-4 py-2 font-medium">Data</th>
              <th className="px-4 py-2 font-medium">Carga horária</th>
              <th className="px-4 py-2 font-medium">Custo</th>
              <th className="px-4 py-2 font-medium">Instrutor</th>
              <th className="px-4 py-2 font-medium">Participantes</th>
              <th className="px-4 py-2" />
            </tr>
          </thead>
          <tbody>
            {treinamentosVisiveis.map((t) => {
              const participantes = participacoesTodas
                .filter((p) => p.treinamento_id === t.id)
                .sort((a, b) => a.colaborador_nome.localeCompare(b.colaborador_nome, "pt-BR"));
              return (
                <LinhaTreinamentoGeral
                  key={t.id}
                  treinamento={t}
                  categorias={categorias}
                  colaboradoresAtivos={colaboradoresAtivos}
                  participantes={participantes}
                  participantesAtuaisIds={participantes.map((p) => p.colaborador_id)}
                />
              );
            })}
            {treinamentosVisiveis.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-6 text-center text-muted-foreground">
                  {termo ? `Nenhum treinamento encontrado para "${buscaTreinamento}".` : "Nenhum treinamento geral registrado."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <PainelAdicionar rotulo="+ Novo treinamento geral">
        {(fechar) => (
          <FormularioTreinamentoGeral
            categorias={categorias}
            colaboradoresAtivos={colaboradoresAtivos}
            aoSalvar={fechar}
          />
        )}
      </PainelAdicionar>
    </div>
  );
}

function LinhaTreinamentoGeral({
  treinamento,
  categorias,
  colaboradoresAtivos,
  participantes,
  participantesAtuaisIds,
}: {
  treinamento: TreinamentoItem;
  categorias: { id: string; nome: string }[];
  colaboradoresAtivos: Colaborador[];
  participantes: ParticipacaoItem[];
  participantesAtuaisIds: string[];
}) {
  const [editando, setEditando] = useState(false);
  const [aberto, setAberto] = useState(false);

  if (editando) {
    return (
      <tr className="border-b border-border last:border-0">
        <td colSpan={8} className="px-4 py-3">
          <FormularioEdicaoTreinamentoGeral
            treinamento={treinamento}
            categorias={categorias}
            colaboradoresAtivos={colaboradoresAtivos}
            participantesAtuaisIds={participantesAtuaisIds}
            aoSalvar={() => setEditando(false)}
            aoCancelar={() => setEditando(false)}
          />
        </td>
      </tr>
    );
  }

  return (
    <>
    <tr
      className={`cursor-pointer border-b border-border last:border-0 hover:bg-muted/30 ${aberto ? "bg-muted/20" : ""}`}
      onClick={() => setAberto(!aberto)}
      title={aberto ? "Fechar a lista de participantes" : "Ver quem fez este treinamento"}
    >
      <td className="px-4 py-2 font-medium text-foreground">
        <span className="flex items-center gap-1.5">
          <ChevronRight
            className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform ${aberto ? "rotate-90" : ""}`}
          />
          {treinamento.nome}
        </span>
      </td>
      <td className="px-4 py-2 text-muted-foreground">{treinamento.categoria_nome ?? "—"}</td>
      <td className="px-4 py-2 text-muted-foreground">{formatarData(treinamento.data)}</td>
      <td className="px-4 py-2 text-muted-foreground">{treinamento.carga_horaria}h</td>
      <td className="px-4 py-2 text-muted-foreground">
        {formatarMoeda(treinamento.custo_total) ?? "—"}
      </td>
      <td className="px-4 py-2 text-muted-foreground">{treinamento.instrutor ?? "—"}</td>
      <td className="px-4 py-2">
        <span className="font-medium text-primary underline-offset-2 hover:underline">
          {treinamento.total_participantes}
        </span>
      </td>
      <td className="px-4 py-2 text-right" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-end gap-1">
          <Button type="button" variant="ghost" size="sm" onClick={() => setEditando(true)}>
            Editar
          </Button>
          <BotaoRemover
            action={() => removerTreinamento(treinamento.id)}
            confirmar="Remover este treinamento? Todas as participações vinculadas somem junto."
          />
        </div>
      </td>
    </tr>
    {aberto && (
      <tr className="border-b border-border bg-muted/20 last:border-0">
        <td colSpan={8} className="px-4 pb-4 pt-1">
          <div className="ml-6 rounded-md border border-border bg-card">
            <p className="border-b border-border px-3 py-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {participantes.length} participante(s) · setor e função na data do treinamento
            </p>
            {participantes.length === 0 ? (
              <p className="px-3 py-3 text-sm text-muted-foreground">Nenhum participante registrado.</p>
            ) : (
              <ul className="grid grid-cols-1 divide-y divide-border sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-3">
                {participantes.map((p) => (
                  <li key={p.participante_id} className="px-3 py-2">
                    <Link
                      href={`/colaboradores/${p.colaborador_id}`}
                      className="font-medium text-foreground hover:text-primary hover:underline"
                    >
                      {p.colaborador_nome}
                    </Link>
                    {p.status_rh === "desligado" && (
                      <span className="ml-2 rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                        Desligado
                      </span>
                    )}
                    <p className="text-xs text-muted-foreground">
                      {[p.setor_nome, p.cargo_nome].filter(Boolean).join(" · ") || "—"}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </td>
      </tr>
    )}
    </>
  );
}

// Busca sem diferenciar maiúsculas nem acentos ("lideranca" encontra "Liderança").
function normalizar(texto: string) {
  return texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

function FormularioEdicaoTreinamentoGeral({
  treinamento,
  categorias,
  colaboradoresAtivos,
  participantesAtuaisIds,
  aoSalvar,
  aoCancelar,
}: {
  treinamento: TreinamentoItem;
  categorias: { id: string; nome: string }[];
  colaboradoresAtivos: Colaborador[];
  participantesAtuaisIds: string[];
  aoSalvar: () => void;
  aoCancelar: () => void;
}) {
  const [state, formAction, pending] = useActionState<TreinamentoFormState, FormData>(
    atualizarTreinamentoGeral.bind(null, treinamento.id),
    undefined,
  );
  const [selecionados, setSelecionados] = useState<Set<string>>(
    () => new Set(participantesAtuaisIds),
  );

  useEffect(() => {
    if (state && "ok" in state) aoSalvar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  return (
    <form
      action={formAction}
      className="max-w-3xl space-y-4 rounded-lg border border-border bg-card p-4"
    >
      {state && "error" in state && (
        <p className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">
          {state.error}
        </p>
      )}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="tge_nome">Nome</Label>
          <Input id="tge_nome" name="nome" required defaultValue={treinamento.nome} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="tge_categoria">Categoria</Label>
          <NativeSelect
            id="tge_categoria"
            name="categoria_id"
            required
            defaultValue={treinamento.categoria_id ?? ""}
          >
            <option value="" disabled>
              Selecione...
            </option>
            {categorias.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome}
              </option>
            ))}
          </NativeSelect>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="tge_data">Data</Label>
          <Input id="tge_data" name="data" type="date" required defaultValue={treinamento.data} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="tge_carga">Carga horária</Label>
          <Input
            id="tge_carga"
            name="carga_horaria"
            type="number"
            step="0.5"
            required
            defaultValue={treinamento.carga_horaria}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="tge_custo">Custo total</Label>
          <Input
            id="tge_custo"
            name="custo_total"
            type="number"
            step="0.01"
            defaultValue={treinamento.custo_total ?? ""}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="tge_instrutor">Instrutor</Label>
          <Input id="tge_instrutor" name="instrutor" defaultValue={treinamento.instrutor ?? ""} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="tge_vencimento">Vencimento (opcional)</Label>
          <Input
            id="tge_vencimento"
            name="data_vencimento"
            type="date"
            defaultValue={treinamento.data_vencimento ?? ""}
          />
        </div>
      </div>

      <SelecaoParticipantes
        colaboradores={colaboradoresAtivos}
        selecionados={selecionados}
        onChange={setSelecionados}
      />
      {participantesAtuaisIds.some((id) => !colaboradoresAtivos.some((c) => c.id === id)) && (
        <p className="text-xs text-muted-foreground">
          Participantes já desligados não aparecem na lista acima, mas continuam
          registrados neste treinamento.
        </p>
      )}

      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={aoCancelar}>
          Cancelar
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? "Salvando..." : "Salvar"}
        </Button>
      </div>
    </form>
  );
}

function FormularioTreinamentoGeral({
  categorias,
  colaboradoresAtivos,
  aoSalvar,
}: {
  categorias: { id: string; nome: string }[];
  colaboradoresAtivos: Colaborador[];
  aoSalvar: () => void;
}) {
  const [state, formAction, pending] = useActionState<TreinamentoFormState, FormData>(
    criarTreinamentoGeral,
    undefined,
  );
  const [selecionados, setSelecionados] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (state && "ok" in state) aoSalvar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  return (
    <form
      action={formAction}
      className="max-w-3xl space-y-4 rounded-lg border border-border bg-card p-4"
    >
      {state && "error" in state && (
        <p className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">
          {state.error}
        </p>
      )}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="tg_nome">Nome</Label>
          <Input id="tg_nome" name="nome" required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="tg_categoria">Categoria</Label>
          <NativeSelect id="tg_categoria" name="categoria_id" required defaultValue="">
            <option value="" disabled>
              Selecione...
            </option>
            {categorias.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome}
              </option>
            ))}
          </NativeSelect>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="tg_data">Data</Label>
          <Input id="tg_data" name="data" type="date" required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="tg_carga">Carga horária</Label>
          <Input id="tg_carga" name="carga_horaria" type="number" step="0.5" required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="tg_custo">Custo total</Label>
          <Input id="tg_custo" name="custo_total" type="number" step="0.01" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="tg_instrutor">Instrutor</Label>
          <Input id="tg_instrutor" name="instrutor" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="tg_vencimento">Vencimento (opcional)</Label>
          <Input id="tg_vencimento" name="data_vencimento" type="date" />
        </div>
      </div>

      <SelecaoParticipantes
        colaboradores={colaboradoresAtivos}
        selecionados={selecionados}
        onChange={setSelecionados}
      />

      <div className="flex justify-end gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Salvando..." : "Criar treinamento"}
        </Button>
      </div>
    </form>
  );
}
