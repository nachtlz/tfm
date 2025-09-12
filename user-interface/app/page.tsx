"use client";
import React, { useMemo, useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  Brain,
  Target,
  Sparkles,
  CalendarDays,
  Activity,
  Search,
} from "lucide-react";
import {
  getTeams,
  getPlayers,
  getStandings,
  getSchedule,
  api,
} from "./apiClient";

// UI utils
const PlayerSelect = ({ value, onChange, exclude = [] }) => {
  const options = PLAYERS.filter((p) => !exclude.includes(p.id));
  return (
    <Select
      value={value ? String(value) : undefined}
      onValueChange={(v) => onChange(Number(v))}
    >
      <SelectTrigger className="w-full">
        <SelectValue placeholder="Selecciona jugador" />
      </SelectTrigger>
      <SelectContent className="max-h-72">
        {options.map((p) => (
          <SelectItem key={p.id} value={String(p.id)}>
            {p.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
};

const TeamSelect = ({ value, onChange }) => (
  <Select
    value={value ? String(value) : undefined}
    onValueChange={(v) => onChange(Number(v))}
  >
    <SelectTrigger className="w-full">
      <SelectValue placeholder="Selecciona equipo" />
    </SelectTrigger>
    <SelectContent>
      {TEAMS.map((t) => (
        <SelectItem key={t.id} value={String(t.id)}>
          {t.name}
        </SelectItem>
      ))}
    </SelectContent>
  </Select>
);

const DistChart = ({ dist }) => {
  if (!dist) return null;
  const data = EVENTS.map((e, i) => ({
    event: e,
    p: Number((dist[i] || 0).toFixed(3)),
  }));
  return (
    <div className="w-full h-72">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data}>
          <XAxis dataKey="event" hide />
          <YAxis domain={[0, "dataMax"]} />
          <Tooltip
            formatter={(v) => [v, "Prob."]}
            labelFormatter={(l) => EVENTS[data.findIndex((d) => d.event === l)]}
          />
          <Bar dataKey="p" />
        </BarChart>
      </ResponsiveContainer>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 mt-3">
        {data.map((d, i) => (
          <div
            key={i}
            className="flex items-center justify-between text-sm bg-muted rounded-xl px-3 py-2"
          >
            <span className="truncate mr-2">{d.event}</span>
            <Badge variant="secondary">{d.p}</Badge>
          </div>
        ))}
      </div>
    </div>
  );
};

function Pill({ children, onRemove }) {
  return (
    <div className="flex items-center gap-2 bg-muted rounded-full px-3 py-1">
      <span className="text-sm">{children}</span>
      {onRemove && (
        <button
          className="text-xs opacity-70 hover:opacity-100"
          onClick={onRemove}
        >
          ✕
        </button>
      )}
    </div>
  );
}

const RosterPicker = ({ title, list, setList, max = 5 }) => {
  const exclude = list;
  const addSlot = (id) => {
    if (!id) return;
    if (list.includes(id)) return;
    if (list.length >= max) return;
    setList([...list, id]);
  };
  const remove = (id) => setList(list.filter((x) => x !== id));
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between mb-3">
        <h4 className="font-semibold">{title}</h4>
        <Badge variant="outline">
          {list.length}/{max}
        </Badge>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <PlayerSelect onChange={addSlot} exclude={exclude} />
        <Button variant="secondary" onClick={() => setList([])}>
          Limpiar
        </Button>
      </div>
      <Separator className="my-3" />
      <div className="flex flex-wrap gap-2">
        {list.map((id) => (
          <Pill key={id} onRemove={() => remove(id)}>
            {PLAYERS.find((p) => p.id === id)?.label || id}
          </Pill>
        ))}
      </div>
    </Card>
  );
};

// -----------------------------
// Vistas
// -----------------------------
function HomeView() {
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <Card className="p-5">
        <div className="flex items-center gap-2 mb-4">
          <CalendarDays className="w-5 h-5" />
          <h3 className="font-semibold text-lg">Calendario</h3>
        </div>
        <div className="space-y-3">
          {MOCK_SCHEDULE.map((g, i) => (
            <div
              key={i}
              className="flex items-center justify-between bg-muted/60 rounded-2xl px-4 py-3"
            >
              <span className="font-medium">
                {g.away} @ {g.home}
              </span>
              <Badge>{g.date}</Badge>
            </div>
          ))}
        </div>
      </Card>

      <Card className="p-5">
        <div className="flex items-center gap-2 mb-4">
          <Activity className="w-5 h-5" />
          <h3 className="font-semibold text-lg">Clasificación</h3>
        </div>
        <div className="space-y-2">
          {MOCK_STANDINGS.map((row, i) => (
            <div
              key={i}
              className="flex items-center justify-between bg-muted/60 rounded-2xl px-4 py-3"
            >
              <span className="font-medium">
                {i + 1}. {row.team}
              </span>
              <Badge variant="secondary">
                {row.w}-{row.l}
              </Badge>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

function DistView() {
  const [off, setOff] = useState([]);
  const [defe, setDefe] = useState([]);
  const [dist, setDist] = useState(null);

  const valid = off.length === 5 && defe.length === 5;

  const run = async () => {
    const res = await api.predictDistribution(off, defe);
    setDist(res);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-4">
        <RosterPicker
          title="Alineación ofensiva (5)"
          list={off}
          setList={setOff}
        />
        <RosterPicker
          title="Alineación defensiva (5)"
          list={defe}
          setList={setDefe}
        />
        <Button className="w-full" disabled={!valid} onClick={run}>
          <Brain className="w-4 h-4 mr-2" /> Predecir distribución
        </Button>
      </div>
      <Card className="p-5">
        <h3 className="font-semibold text-lg mb-2">Distribución predicha</h3>
        {!dist ? (
          <p className="text-sm text-muted-foreground">
            Configura ambas alineaciones (5 + 5) y pulsa predecir.
          </p>
        ) : (
          <DistChart dist={dist} />
        )}
      </Card>
    </div>
  );
}

function BestLineupView() {
  const [teamId, setTeamId] = useState();
  const [defe, setDefe] = useState([]);
  const [best, setBest] = useState([]);

  const run = async () => {
    if (!teamId || defe.length !== 5) return;
    const res = await api.bestLineup(teamId, defe);
    setBest(res);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-4">
        <Card className="p-4">
          <h4 className="font-semibold mb-3">Tu equipo</h4>
          <TeamSelect value={teamId} onChange={setTeamId} />
        </Card>
        <RosterPicker
          title="Alineación defensiva rival (5)"
          list={defe}
          setList={setDefe}
        />
        <Button
          className="w-full"
          disabled={!teamId || defe.length !== 5}
          onClick={run}
        >
          <Target className="w-4 h-4 mr-2" /> Calcular mejor quinteto
        </Button>
      </div>
      <Card className="p-5">
        <h3 className="font-semibold text-lg mb-2">Quinteto recomendado</h3>
        {!best.length ? (
          <p className="text-sm text-muted-foreground">
            Selecciona tu equipo y la defensa rival.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {best.map((id) => (
              <Pill key={id}>
                {PLAYERS.find((p) => p.id === id)?.label || id}
              </Pill>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

function KeyPieceView() {
  const [four, setFour] = useState([]);
  const [defe, setDefe] = useState([]);
  const [best, setBest] = useState(null);

  const run = async () => {
    if (four.length !== 4 || defe.length !== 5) return;
    const res = await api.bestFifth(four, defe);
    setBest(res);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-4">
        <RosterPicker
          title="Tu alineación ofensiva (4)"
          list={four}
          setList={setFour}
          max={4}
        />
        <RosterPicker
          title="Alineación defensiva rival (5)"
          list={defe}
          setList={setDefe}
        />
        <Button
          className="w-full"
          disabled={four.length !== 4 || defe.length !== 5}
          onClick={run}
        >
          <Sparkles className="w-4 h-4 mr-2" /> Encontrar pieza clave
        </Button>
      </div>
      <Card className="p-5">
        <h3 className="font-semibold text-lg mb-2">Recomendación</h3>
        {!best ? (
          <p className="text-sm text-muted-foreground">
            Selecciona 4 ofensivos y 5 defensores rivales.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            <Pill>{PLAYERS.find((p) => p.id === best)?.label || best}</Pill>
          </div>
        )}
      </Card>
    </div>
  );
}

function SimilarView() {
  const [player, setPlayer] = useState();
  const [sim, setSim] = useState([]);

  const run = async () => {
    if (!player) return;
    const res = await api.similarPlayers(player);
    setSim(res);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card className="p-5">
        <h3 className="font-semibold text-lg mb-4">Jugador de referencia</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2">
            <PlayerSelect value={player} onChange={setPlayer} />
          </div>
          <Button onClick={run} disabled={!player}>
            <Search className="w-4 h-4 mr-2" /> Buscar similares
          </Button>
        </div>
      </Card>
      <Card className="p-5">
        <h3 className="font-semibold text-lg mb-2">Similares</h3>
        {!sim.length ? (
          <p className="text-sm text-muted-foreground">
            Selecciona un jugador y pulsa buscar.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {sim.map((id) => (
              <Pill key={id}>
                {PLAYERS.find((p) => p.id === id)?.label || id}
              </Pill>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

// -----------------------------
// Shell
// -----------------------------
export default function NBA2VecApp() {
  const [tab, setTab] = useState("home");

  const [teams, setTeams] = useState([]);
  const [players, setPlayers] = useState([]);
  const [standings, setStandings] = useState([]);
  const [schedule, setSchedule] = useState([]);

  useEffect(() => {
    (async () => {
      try {
        const [t, s, sch] = await Promise.all([
          getTeams(),
          getStandings("2024-25"),
          getSchedule("2024-25"),
        ]);
        setTeams(t);
        setStandings(s);
        setSchedule(sch);

        // Carga jugadores del primer equipo como ejemplo:
        if (t.length) {
          const ps = await getPlayers(t[0].id);
          setPlayers(ps);
        }
      } catch (e) {
        console.error("Error cargando datos", e);
      }
    })();
  }, []);

  return (
    <div className="max-w-7xl mx-auto p-6">
      <header className="mb-6">
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <img
                src="/nbaicon.png"
                alt="NBA - Análisis de Jugadores"
                className="w-15 h-10"
              />
              <h1 className="text-2xl font-bold tracking-tight">
                Análisis de Jugadores
              </h1>
            </div>
          </div>
        </motion.div>
      </header>

      <Tabs value={tab} onValueChange={setTab} className="w-full">
        <TabsList className="grid grid-cols-5 w-full">
          <TabsTrigger value="home">Inicio</TabsTrigger>
          <TabsTrigger value="dist">Distribución</TabsTrigger>
          <TabsTrigger value="best">Mejor quinteto</TabsTrigger>
          <TabsTrigger value="key">Pieza clave</TabsTrigger>
          <TabsTrigger value="sim">Similares</TabsTrigger>
        </TabsList>

        <TabsContent value="home" className="mt-6">
          <HomeView />
        </TabsContent>
        <TabsContent value="dist" className="mt-6">
          <DistView />
        </TabsContent>
        <TabsContent value="best" className="mt-6">
          <BestLineupView />
        </TabsContent>
        <TabsContent value="key" className="mt-6">
          <KeyPieceView />
        </TabsContent>
        <TabsContent value="sim" className="mt-6">
          <SimilarView />
        </TabsContent>
      </Tabs>
    </div>
  );
}
