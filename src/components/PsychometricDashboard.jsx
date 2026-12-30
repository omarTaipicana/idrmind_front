import { usePsychometricReports } from "../preferences/usePsychometricReports";
import { useEffect, useMemo, useRef, useState } from "react";

import axios from "axios";

import getConfigToken from "../services/getConfigToken";

import {
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    Legend,
    LabelList,
    Line,
    LineChart,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";

import usePsychometricDashboard from "../hooks/usePsychometricDashboard";

import "./styles/PsychometricDashboard.css";

const API_URL =
    import.meta.env.VITE_API_URL;

/* =========================================================
   PALETA GENERAL DE RESPALDO
========================================================= */

const FALLBACK_COLORS = [
    "#173a8a",
    "#28a7e8",
    "#f2b705",
    "#16a36d",
    "#8b5cf6",
    "#ef6c57",
    "#667085",
    "#d946ef",
];

/* =========================================================
   COLORES SEMÁNTICOS

   IMPORTANTE:
   Estos colores NO dependen de la posición del dato.

   ROJO siempre será rojo.
   AZUL siempre será azul.
   VERDE siempre será verde.
   AMARILLO siempre será amarillo.
========================================================= */

const DIMENSION_COLORS = {
    /* =========================
       ANIMODO
    ========================= */

    animodo: {
        CAMALEON: "#16a36d",
        "CAMALEÓN": "#16a36d",

        DELFIN: "#28a7e8",
        "DELFÍN": "#28a7e8",

        CASTOR: "#9a6700",

        BUHO: "#6c5ce7",
        "BÚHO": "#6c5ce7",

        ABEJA: "#f2b705",
    },

    /* =========================
       COMUNICACIÓN
    ========================= */

    comunicacion: {
        AMARILLO: "#f2b705",
        ROJO: "#d92d20",
        AZUL: "#175cd3",
        VERDE: "#079455",
    },

    /* =========================
       CEREBRO
  
       Coincide con la lógica visual
       utilizada en el resultado:
       Izquierdo = amarillo
       Central   = rojo
       Derecho   = azul
    ========================= */

    cerebro: {
        IZQUIERDO: "#f2b705",
        CENTRAL: "#d92d20",
        DERECHO: "#175cd3",
    },

    /* =========================
       NEGOCIACIÓN
    ========================= */

    negociacion: {
        BAJO: "#d92d20",
        MEDIO: "#f79009",
        ALTO: "#079455",
    },

    /* =========================
       VAK
    ========================= */

    vak: {
        VISUAL: "#175cd3",
        AUDITIVO: "#d92d20",
        KINESTESICO: "#079455",
        "KINESTÉSICO": "#079455",
    },

    /* =========================
       PERSISTENCIA
    ========================= */

    persistencia: {
        SI: "#079455",
        "SÍ": "#079455",

        NO: "#667085",

        ALERTA: "#f79009",
    },

    /* =========================
       GÉNERO
    ========================= */

    genero: {
        MASCULINO: "#175cd3",
        HOMBRE: "#175cd3",
        M: "#175cd3",
        FEMENINO: "#d946ef",
        MUJER: "#d946ef",
        F: "#d946ef",
    },

    /* =========================
       RANGO ETARIO
    ========================= */

    rangoEtario: {
        GEN_0: "#28a7e8",
        GEN_1: "#173a8a",
        GEN_2: "#8b5cf6",
        GEN_3: "#667085",
    },

    /* =========================
       PRODUCTIVIDAD
    ========================= */

    productividad: {
        A: "#067647",
        B: "#079455",
        C: "#175cd3",
        D: "#f79009",
        E: "#d92d20",
        F: "#912018",
    },
};

/* =========================================================
   ETIQUETAS
========================================================= */

const LABELS = {
    genero: "Género",

    rangoEtario:
        "Rango etario",

    animodo: "Animodo",

    comunicacion:
        "Comunicación",

    cerebro:
        "Tipo de cerebro",

    negociacion:
        "Forma negociadora",

    vak:
        "VAK",

    persistencia:
        "Persistencia",

    productividad:
        "Productividad",

    personalidad:
        "Personalidad",
};

/* =========================================================
   HELPERS
========================================================= */

const normalizeKey = (
    value,
) => {
    return String(
        value || "",
    )
        .trim()
        .toUpperCase();
};

const AGE_GROUP_LABELS = {
    GEN_0: "Menor de 18",
    GEN_1: "18 - 35",
    GEN_2: "36 - 45",
    GEN_3: "46 en adelante",
};

const AGE_GROUP_ORDER = {
    GEN_0: 0,
    GEN_1: 1,
    GEN_2: 2,
    GEN_3: 3,
};

const PRODUCTIVITY_LABELS = {
    A: "Élite Productiva",
    B: "Alto Desempeño",
    C: "Productividad Estratégica",
    D: "Productividad Consolidada",
    E: "Productividad Emergente",
    F: "Potencial Productivo",
};

/* Rangos definidos en psychometricScoring.service.js */
const NEGOTIATION_RANGES = {
    "MAESTRO DE LA NEGOCIACIÓN": "81–90 puntos",
    "MAESTRO DE LA NEGOCIACION": "81–90 puntos",
    "ESTRATEGA DE INFLUENCIA": "71–80 puntos",
    "ARQUITECTO DE ACUERDOS": "61–70 puntos",
    "EXPLORADOR ESTRATÉGICO": "30–60 puntos",
    "EXPLORADOR ESTRATEGICO": "30–60 puntos",
};

const getNegotiationRange = (value) =>
    NEGOTIATION_RANGES[normalizeKey(value)] || "";

const orderDistributionData = (
    dimension,
    items = [],
) => {
    const data = [
        ...(items || []),
    ];

    if (
        dimension ===
        "rangoEtario"
    ) {
        return data.sort(
            (a, b) =>
                (
                    AGE_GROUP_ORDER[
                        a.key
                    ] ?? 99
                ) -
                (
                    AGE_GROUP_ORDER[
                        b.key
                    ] ?? 99
                ),
        );
    }

    if (
        dimension ===
        "personalidad"
    ) {
        return data.sort(
            (a, b) =>
                Number(b?.cantidad || 0) -
                Number(a?.cantidad || 0),
        );
    }

    return data;
};

const getDisplayValue = (
    dimension,
    value,
) => {
    if (
        dimension ===
        "rangoEtario"
    ) {
        return (
            AGE_GROUP_LABELS[
            value
            ] ||
            value
        );
    }

    return value;
};

const getDimensionColor = (
    dimension,
    value,
    fallbackIndex = 0,
) => {
    const normalized =
        normalizeKey(value);

    const semanticColor =
        DIMENSION_COLORS[
        dimension
        ]?.[normalized];

    if (
        semanticColor
    ) {
        return semanticColor;
    }

    return FALLBACK_COLORS[
        fallbackIndex %
        FALLBACK_COLORS.length
    ];
};

const formatMoneyForLocale = (
    language,
    value,
) => {
    return new Intl.NumberFormat(
        language === "es" ? "es-EC" : language,
        {
            style:
                "currency",

            currency:
                "USD",

            minimumFractionDigits:
                2,
        },
    ).format(
        Number(
            value || 0,
        ),
    );
};

const formatDate = (
    value,
) => {
    if (!value) {
        return "—";
    }

    try {
        return new Intl.DateTimeFormat(
            "es-EC",
            {
                year:
                    "numeric",

                month:
                    "2-digit",

                day:
                    "2-digit",
            },
        ).format(
            new Date(
                value,
            ),
        );
    } catch {
        return value;
    }
};

/* =========================================================
   TOOLTIP DISTRIBUCIÓN
========================================================= */

const DistributionTooltip = ({
    active,
    payload,
    total = 0,
    filterKey,
}) => {
    const { t } = usePsychometricReports();
    if (
        !active ||
        !payload?.length
    ) {
        return null;
    }

    const item =
        payload[0]?.payload;

    if (!item) {
        return null;
    }

    return (
        <div className="psyDashTooltip">
            <strong>
                {t(item.label || item.key)}
                {filterKey === "negociacion" &&
                getNegotiationRange(item.label || item.key)
                    ? ` · ${getNegotiationRange(item.label || item.key)}`
                    : ""}
                {filterKey === "productividad" &&
                PRODUCTIVITY_LABELS[normalizeKey(item.key)]
                    ? ` - ${PRODUCTIVITY_LABELS[normalizeKey(item.key)]}`
                    : ""}
            </strong>

            <span>
                {t("Personas:")}{" "}
                {item.cantidad} / {total}
            </span>

            <span>
                {t("Porcentaje:")}{" "}
                {item.porcentaje}%
            </span>
        </div>
    );
};

/* =========================================================
   GRÁFICO DE DISTRIBUCIÓN
========================================================= */

const DistributionChart = ({
    title,

    filterKey,

    distribution = [],

    activeValue,

    onSelect,

    type = "bar",

    subtitle = null,
}) => {
    const { t } = usePsychometricReports();
    const chartData =
        orderDistributionData(
            filterKey,
            distribution,
        ).map(
            (item) => ({
                ...item,
                displayKey: t(item.label || getDisplayValue(filterKey, item.key)),
            }),
        );

    const totalGroup = chartData.reduce(
        (total, item) =>
            total + Number(item?.cantidad || 0),
        0,
    );

    const handleSelect = (
        value,
    ) => {
        if (!value) {
            return;
        }

        onSelect(
            filterKey,
            value,
        );
    };

    return (
        <article className="psyDashPanel">
            <div className="psyDashPanel__header">

                <div>
                    <span className="psyDashEyebrow">
                        {t("Filtro interactivo")}
                    </span>

                    <h3>
                        {t(title)}
                    </h3>

                    {subtitle && (
                        <p className="psyDashPanel__subtitle">
                            {t(subtitle)}
                        </p>
                    )}
                </div>

                {activeValue && (
                    <button
                        type="button"
                        className="psyDashMiniClear"
                        onClick={() =>
                            onSelect(
                                filterKey,
                                activeValue,
                            )
                        }
                        title={t("Quitar filtro")}
                    >
                        {t(getDisplayValue(filterKey, activeValue))}
                        {" ×"}
                    </button>
                )}
            </div>

            {filterKey === "negociacion" && chartData.length > 0 && (
                <div className="psyDashNegotiationLegend">
                    {chartData.map((item, index) => (
                        <span key={`neg-range-${item.key}`}>
                            <i
                                style={{
                                    backgroundColor: getDimensionColor(
                                        filterKey,
                                        item.key,
                                        index,
                                    ),
                                }}
                            />
                            <strong>{item.label || item.key}</strong>
                            <em>{getNegotiationRange(item.label || item.key)}</em>
                        </span>
                    ))}
                </div>
            )}

            {!distribution?.length ? (
                <div className="psyDashEmpty">
                    {t("Sin datos para los filtros actuales.")}
                </div>
            ) : (
                <div className="psyDashChart">

                    <ResponsiveContainer
                        width="100%"
                        height="100%"
                    >
                        {type ===
                            "pie" ? (
                            <PieChart>

                                <Pie
                                    data={
                                        chartData
                                    }
                                    dataKey="cantidad"
                                    nameKey="displayKey"
                                    innerRadius={52}
                                    outerRadius={88}
                                    paddingAngle={3}
                                    stroke="#ffffff"
                                    strokeWidth={2}
                                    labelLine={false}
                                    label={({
                                        payload,
                                    }) =>
                                        payload?.cantidad ??
                                        ""
                                    }
                                    onClick={(
                                        entry,
                                    ) =>
                                        handleSelect(
                                            entry?.key,
                                        )
                                    }
                                    style={{
                                        cursor:
                                            "pointer",
                                    }}
                                >
                                    <LabelList
                                        dataKey="cantidad"
                                        position="top"
                                        fill="#344054"
                                        fontSize={12}
                                        fontWeight={800}
                                    />

                                    {chartData.map(
                                        (
                                            item,
                                            index,
                                        ) => (
                                            <Cell
                                                key={`${filterKey}-${item.key}`}
                                                fill={getDimensionColor(
                                                    filterKey,
                                                    item.key,
                                                    index,
                                                )}
                                                opacity={
                                                    !activeValue ||
                                                        activeValue ===
                                                        item.key
                                                        ? 1
                                                        : 0.24
                                                }
                                                cursor="pointer"
                                            />
                                        ),
                                    )}
                                </Pie>

                                <Tooltip
                                    content={
                                        <DistributionTooltip
                                            total={totalGroup}
                                            filterKey={filterKey}
                                        />
                                    }
                                />

                                <Legend />

                            </PieChart>
                        ) : (
                            <BarChart
                                data={
                                    chartData
                                }
                                margin={{
                                    top: 26,
                                    right: 12,
                                    left: 0,
                                    bottom:
                                        filterKey ===
                                        "personalidad"
                                            ? 82
                                            : chartData.length >
                                                4
                                                ? 52
                                                : 18,
                                }}
                            >

                                <CartesianGrid
                                    strokeDasharray="3 3"
                                    vertical={
                                        false
                                    }
                                />

                                <XAxis
                                    dataKey="displayKey"
                                    interval={0}
                                    angle={
                                        filterKey ===
                                        "personalidad"
                                            ? -35
                                            : chartData.length >
                                                4
                                                ? -18
                                                : 0
                                    }
                                    textAnchor={
                                        filterKey ===
                                            "personalidad" ||
                                        chartData.length >
                                            4
                                            ? "end"
                                            : "middle"
                                    }
                                    height={
                                        filterKey ===
                                        "personalidad"
                                            ? 105
                                            : chartData.length >
                                                4
                                                ? 72
                                                : 42
                                    }
                                    tick={{
                                        fontSize:
                                            filterKey ===
                                            "personalidad"
                                                ? 11
                                                : 12,
                                    }}
                                />

                                <YAxis
                                    allowDecimals={
                                        false
                                    }
                                />

                                <Tooltip
                                    content={
                                        <DistributionTooltip
                                            total={totalGroup}
                                            filterKey={filterKey}
                                        />
                                    }
                                />

                                <Bar
                                    dataKey="cantidad"
                                    radius={[
                                        8,
                                        8,
                                        0,
                                        0,
                                    ]}
                                    isAnimationActive
                                >
                                    <LabelList
                                        dataKey="cantidad"
                                        position="top"
                                        fill="#344054"
                                        fontSize={12}
                                        fontWeight={800}
                                    />

                                    {chartData.map(
                                        (
                                            item,
                                            index,
                                        ) => (
                                            <Cell
                                                key={`${filterKey}-${item.key}`}
                                                fill={getDimensionColor(
                                                    filterKey,
                                                    item.key,
                                                    index,
                                                )}
                                                opacity={
                                                    !activeValue ||
                                                        activeValue ===
                                                        item.key
                                                        ? 1
                                                        : 0.24
                                                }
                                                cursor="pointer"
                                                onClick={() =>
                                                    handleSelect(
                                                        item.key,
                                                    )
                                                }
                                            />
                                        ),
                                    )}
                                </Bar>

                            </BarChart>
                        )}
                    </ResponsiveContainer>
                </div>
            )}
        </article>
    );
};

/* =========================================================
   GRÁFICO PROMEDIOS
========================================================= */

const AverageValuesChart = ({
    title,

    dimension,

    values = {},

    suffix = "%",
}) => {
    const { t } = usePsychometricReports();
    const data =
        Object.entries(
            values || {},
        ).map(
            ([
                key,
                value,
            ]) => ({
                key,
                value:
                    Number(
                        value || 0,
                    ),
            }),
        );

    if (
        !data.length
    ) {
        return null;
    }

    return (
        <article className="psyDashPanel">

            <div className="psyDashPanel__header">
                <div>
                    <span className="psyDashEyebrow">
                        {t("Promedio del grupo")}
                    </span>

                    <h3>
                        {t(title)}
                    </h3>
                </div>
            </div>

            <div className="psyDashChart">

                <ResponsiveContainer
                    width="100%"
                    height="100%"
                >
                    <BarChart
                        data={data}
                        margin={{
                            top: 12,
                            right: 12,
                            left: 0,
                            bottom: 10,
                        }}
                    >

                        <CartesianGrid
                            strokeDasharray="3 3"
                            vertical={
                                false
                            }
                        />

                        <XAxis
                            dataKey="key"
                            tickFormatter={t}
                            interval={0}
                        />

                        <YAxis />

                        <Tooltip
                            formatter={(
                                value,
                            ) => [
                                    `${value}${suffix}`,
                                    "Promedio",
                                ]}
                        />

                        <Bar
                            dataKey="value"
                            radius={[
                                8,
                                8,
                                0,
                                0,
                            ]}
                        >
                            <LabelList
                                dataKey="value"
                                position="top"
                                formatter={(value) =>
                                    `${value}${suffix}`
                                }
                                fill="#344054"
                                fontSize={12}
                                fontWeight={800}
                            />

                            {data.map(
                                (
                                    item,
                                    index,
                                ) => (
                                    <Cell
                                        key={`${dimension}-${item.key}`}
                                        fill={getDimensionColor(
                                            dimension,
                                            item.key,
                                            index,
                                        )}
                                    />
                                ),
                            )}
                        </Bar>

                    </BarChart>
                </ResponsiveContainer>
            </div>

        </article>
    );
};

/* =========================================================
   RESUMEN INTERPRETATIVO DEL GRUPO
========================================================= */

const GroupInterpretationPanel = ({
    interpretation,
}) => {
    const { t } = usePsychometricReports();
    if (
        !interpretation
    ) {
        return null;
    }

    const strengths =
        Array.isArray(
            interpretation.strengths,
        )
            ? interpretation.strengths
            : [];

    const attention =
        Array.isArray(
            interpretation.attention,
        )
            ? interpretation.attention
            : [];

    return (
        <article className="psyDashPanel psyDashGroupInsight">

            <div className="psyDashPanel__header">
                <div>
                    <span className="psyDashEyebrow">
                        {t("Lectura ejecutiva")}
                    </span>

                    <h3>
                        {t(interpretation.title || "Resumen interpretativo del grupo")}
                    </h3>
                </div>

                <span className="psyDashGroupInsight__count">
                    {interpretation.totalResultados || 0}
                    {" "}
                    {t("resultados")}
                </span>
            </div>

            <div className="psyDashGroupInsight__body">

                {interpretation.introduction && (
                    <p className="psyDashGroupInsight__intro">
                        {interpretation.introduction}
                    </p>
                )}

                {interpretation.summary && (
                    <p className="psyDashGroupInsight__summary">
                        {interpretation.summary}
                    </p>
                )}

                {strengths.length > 0 && (
                    <div className="psyDashGroupInsight__section">
                        <strong>
                            {t("Perfil predominante")}
                        </strong>

                        {strengths.map(
                            (item, index) => (
                                <p
                                    key={`group-strength-${index}`}
                                >
                                    {item}
                                </p>
                            ),
                        )}
                    </div>
                )}

                {attention.length > 0 && (
                    <div className="psyDashGroupInsight__section psyDashGroupInsight__section--attention">
                        <strong>
                            {t("Insumos para la gestión")}
                        </strong>

                        {attention.map(
                            (item, index) => (
                                <p
                                    key={`group-attention-${index}`}
                                >
                                    {item}
                                </p>
                            ),
                        )}
                    </div>
                )}

            </div>

        </article>
    );
};

/* =========================================================
   COMPONENTE PRINCIPAL
========================================================= */


const PSY_COLUMNS = [
  { id: "participante", label: "Participante" },
  { id: "empresa", label: "Empresa / sección" },
  { id: "vincular", label: "Vincular empresa" },
  { id: "genero", label: "Género" },
  { id: "edad", label: "Rango etario" },
  { id: "animodo", label: "Animodo" },
  { id: "comunicacion", label: "Comunicación" },
  { id: "cerebro", label: "Cerebro" },
  { id: "negociacion", label: "Negociación" },
  { id: "vak", label: "VAK" },
  { id: "persistencia", label: "Persistencia" },
  { id: "productividad", label: "Productividad" },
  { id: "fecha", label: "Finalización" }
];
const PSY_DEFAULT_ORDER = ["fecha", ...PSY_COLUMNS.map(c => c.id).filter(id => id !== "fecha")];
const psyOrderKey = () => {
    try {
        const token = localStorage.getItem("token") || "";
        const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g,"+").replace(/_/g,"/")));
        return `idrmind.psychometric.participants.columns.v1.${payload?.user?.id || "default"}`;
    } catch { return "idrmind.psychometric.participants.columns.v1.default"; }
};
const loadPsyOrder = () => {
    try {
        const stored = JSON.parse(localStorage.getItem(psyOrderKey()));
        if (Array.isArray(stored) && stored.length === PSY_DEFAULT_ORDER.length &&
            PSY_DEFAULT_ORDER.every(id => stored.includes(id))) return stored;
    } catch { /* storage no disponible */ }
    return PSY_DEFAULT_ORDER;
};
const psyValue = (row, id) => {
    switch(id) {
        case "participante": return row.participante?.nombreCompleto;
        case "empresa": return row.empresa?.nombre || row.empresa?.razonSocial;
        case "vincular": return row.empresa?.nombre;
        case "genero": return row.participante?.genero;
        case "edad": return row.participante?.rangoEtario;
        case "animodo": return row.resultado?.animodo;
        case "comunicacion": return row.resultado?.comunicacion;
        case "cerebro": return row.resultado?.cerebro;
        case "negociacion": return row.resultado?.negociacion;
        case "vak": return row.resultado?.vak;
        case "persistencia": return row.resultado?.persistenciaPuntaje;
        case "productividad": return row.resultado?.productividadPorcentaje;
        case "fecha": return row.fechaFinalizacion;
        default: return "";
    }
};
const psyCompare = (a, b, key) => {
    const x = psyValue(a,key), y = psyValue(b,key);
    if (key === "fecha") return (new Date(x || 0).getTime() || 0) - (new Date(y || 0).getTime() || 0);
    if (typeof x === "number" || typeof y === "number") return Number(x || 0) - Number(y || 0);
    return String(x ?? "").localeCompare(String(y ?? ""), "es", {numeric:true,sensitivity:"base"});
};

const PsychometricDashboard = ({ canManage, canDelete }) => {
    const { language, t } = usePsychometricReports();
    const formatMoney = value => formatMoneyForLocale(language, value);
    const {
        filters,

        summary,

        analytics,

        filterOptions,

        organizations,

        participants,

        participantDetail,

        participantPage,

        participantLimit,

        participantSearch,

        loading,

        loadingDetail,

        linkingParticipantOrganization,

        error,

        companyAccess,
        loadingCompanyAccess,
        companyAccessAction,
        companyAccessMessage,
        companyAccessError,

        setParticipantPage,

        setParticipantLimit,

        setParticipantSearch,

        updateFilter,

        setFilterValue,

        selectCompanySection,

        clearFilters,

        loadDashboard,

        loadParticipantDetail,

        closeParticipantDetail,

        linkParticipantOrganization,

        loadCompanyAccessStatus,
        sendCompanyAccess,
        setCompanyAccessActive,
        clearCompanyAccessFeedback,
    } =
        usePsychometricDashboard();
    const [psyColumnOrder, setPsyColumnOrder] = useState(loadPsyOrder);
    const [psySort, setPsySort] = useState({ id: "fecha", direction: "desc" });
    const [psyDragging, setPsyDragging] = useState(null);
    const [psyDelete, setPsyDelete] = useState(null);
    const [psyDeleteCode, setPsyDeleteCode] = useState("");
    const [psyDeleteStatus, setPsyDeleteStatus] = useState("");
    const [psyDeleteBusy, setPsyDeleteBusy] = useState(false);
    const [psyDeleteExpires, setPsyDeleteExpires] = useState(null);
    useEffect(() => { try { localStorage.setItem(psyOrderKey(), JSON.stringify(psyColumnOrder)); } catch {} }, [psyColumnOrder]);
    const psyRows = useMemo(() => [...(participants?.data || [])].sort((a,b) => {
        const result = psyCompare(a,b,psySort.id);
        return psySort.direction === "asc" ? result : -result;
    }), [participants?.data,psySort]);
    const psyMoveColumn = (from,to) => {
        if (!from || from === to) return;
        setPsyColumnOrder(previous => {
            const next = [...previous]; next.splice(next.indexOf(from),1);
            next.splice(next.indexOf(to),0,from); return next;
        });
    };
    const psyCell = (row, id) => {
        switch(id) {
            case "participante": return (<>
<div className="psyDashParticipantIdentity">
                                                                <div className="psyDashParticipantIdentity__nameRow">
                                                                    <strong>
                                                                        {row.participante?.nombreCompleto || "—"}
                                                                    </strong>
                                                                    <div className="psyDashParticipantIconActions">
                                                                        <button
                                                                            type="button"
                                                                            className="psyDashParticipantIconBtn"
                                                                            onClick={() => loadParticipantDetail(row.evaluationId)}
                                                                            title={t("Ver detalle")}
                                                                            aria-label={`Ver detalle de ${row.participante?.nombreCompleto || "participante"}`}
                                                                        >
                                                                            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                                                                <circle cx="12" cy="12" r="9" />
                                                                                <path d="M12 11v5M12 8h.01" />
                                                                            </svg>
                                                                        </button>
                                                                        <a
                                                                            href={`#/resultado-psicometrico-admin/${row.evaluationId}`}
                                                                            className="psyDashParticipantIconBtn psyDashParticipantIconBtn--result"
                                                                            title="Ver resultado"
                                                                            aria-label={`Ver resultado de ${row.participante?.nombreCompleto || "participante"}`}
                                                                            target="_blank"
                                                                            rel="noopener noreferrer"
                                                                        >
                                                                            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                                                                <path d="M2 12s3.7-7 10-7 10 7 10 7-3.7 7-10 7S2 12 2 12Z" />
                                                                                <circle cx="12" cy="12" r="3" />
                                                                            </svg>
                                                                        </a>
                                                                        {canDelete && <button type="button" className="psyDashParticipantIconBtn psyDashParticipantIconBtn--delete" title={t("Eliminar evaluación")} aria-label={t("Eliminar evaluación")} onClick={() => psyRequestDelete(row)}>
                                                                            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m5 4v7m4-7v7" /></svg>
                                                                        </button>}
                                                                    </div>
                                                                </div>
                                                                <small>{row.participante?.email || "—"}</small>
                                                            </div>
            </>);
            case "empresa": return (<>
<strong>
                                                                {row
                                                                    .empresa
                                                                    ?.nombreComercial ||
                                                                    row
                                                                        .empresa
                                                                        ?.razonSocial ||
                                                                    (
                                                                        row.tipoParticipante ===
                                                                            "individual"
                                                                            ? "Individual"
                                                                            : "—"
                                                                    )}
                                                            </strong>

                                                            <small>
                                                                {
                                                                    row
                                                                        .seccion
                                                                        ?.nombre ||
                                                                    "—"
                                                                }
                                                            </small>
            </>);
            case "vincular": return (<>
{canManage && <button
                                                                type="button"
                                                                className={`psyDashLinkOrgBtn ${
                                                                    row
                                                                        .empresa
                                                                        ?.id
                                                                        ? "psyDashLinkOrgBtn--linked"
                                                                        : ""
                                                                }`}
                                                                onClick={() =>
                                                                    openOrganizationLinkModal(
                                                                        row,
                                                                    )
                                                                }
                                                                title={
                                                                    row
                                                                        .empresa
                                                                        ?.id
                                                                        ? "Cambiar empresa y sección de esta evaluación"
                                                                        : "Vincular esta evaluación a una empresa y sección"
                                                                }
                                                            >
                                                                {row
                                                                    .empresa
                                                                    ?.id
                                                                    ? "Cambiar"
                                                                    : "Vincular"}
                                                            </button>}
            </>);
            case "genero": return (<>
<strong>
                                                                {
                                                                    row
                                                                        .participante
                                                                        ?.genre ||
                                                                    "—"
                                                                }
                                                            </strong>
            </>);
            case "edad": return (<>
<strong>
                                                                {
                                                                    row
                                                                        .participante
                                                                        ?.rangoEtarioLabel ||
                                                                    getDisplayValue(
                                                                        "rangoEtario",
                                                                        row
                                                                            .participante
                                                                            ?.rangoEtario,
                                                                    ) ||
                                                                    "—"
                                                                }
                                                            </strong>

                                                            {row
                                                                .participante
                                                                ?.edad !==
                                                                null &&
                                                                row
                                                                    .participante
                                                                    ?.edad !==
                                                                undefined && (
                                                                    <small>
                                                                        {
                                                                            row
                                                                                .participante
                                                                                ?.edad
                                                                        }{" "}
                                                                        años
                                                                    </small>
                                                                )}
            </>);
            case "animodo": return (<>
<strong>
                                                                {
                                                                    row
                                                                        .resultado
                                                                        ?.animodoCategoria ||
                                                                    row
                                                                        .resultado
                                                                        ?.animodo ||
                                                                    "—"
                                                                }
                                                            </strong>

                                                            {row
                                                                .resultado
                                                                ?.animodo &&
                                                                row
                                                                    .resultado
                                                                    ?.animodoCategoria &&
                                                                row
                                                                    .resultado
                                                                    ?.animodo !==
                                                                row
                                                                    .resultado
                                                                    ?.animodoCategoria && (
                                                                    <small>
                                                                        {
                                                                            row
                                                                                .resultado
                                                                                ?.animodo
                                                                        }
                                                                    </small>
                                                                )}
            </>);
            case "comunicacion": return (<>
{
                                                                row
                                                                    .resultado
                                                                    ?.comunicacion ||
                                                                "—"
                                                            }
            </>);
            case "cerebro": return (<>
<strong>
                                                                {
                                                                    row
                                                                        .resultado
                                                                        ?.cerebro ||
                                                                    "—"
                                                                }
                                                            </strong>

                                                            <small>
                                                                {
                                                                    row
                                                                        .resultado
                                                                        ?.cerebroTipo ||
                                                                    ""
                                                                }
                                                            </small>
            </>);
            case "negociacion": return (<>
{
                                                                row
                                                                    .resultado
                                                                    ?.negociacion ||
                                                                "—"
                                                            }

                                                            <small>
                                                                {
                                                                    row
                                                                        .resultado
                                                                        ?.negociacionPuntaje ??
                                                                    "—"
                                                                }{" "}
                                                                pts
                                                            </small>
            </>);
            case "vak": return (<>
<strong>
                                                                {
                                                                    row
                                                                        .resultado
                                                                        ?.vak ||
                                                                    "—"
                                                                }
                                                            </strong>

                                                            {row
                                                                .resultado
                                                                ?.vakEmpate && (
                                                                    <small>
                                                                        Empate:{" "}
                                                                        {(
                                                                            row
                                                                                .resultado
                                                                                ?.vakEmpates ||
                                                                            []
                                                                        ).join(
                                                                            " / ",
                                                                        )}
                                                                    </small>
                                                                )}
            </>);
            case "persistencia": return (<>
{
                                                                row
                                                                    .resultado
                                                                    ?.persistencia ||
                                                                "—"
                                                            }

                                                            <small>
                                                                {
                                                                    row
                                                                        .resultado
                                                                        ?.persistenciaPuntaje ??
                                                                    "—"
                                                                }
                                                                /4
                                                            </small>
            </>);
            case "productividad": return (<>
<strong>
                                                                {
                                                                    row
                                                                        .resultado
                                                                        ?.productividad ||
                                                                    "—"
                                                                }
                                                            </strong>

                                                            <small>
                                                                {
                                                                    row
                                                                        .resultado
                                                                        ?.productividadPorcentaje ??
                                                                    0
                                                                }
                                                                %
                                                            </small>
            </>);
            case "fecha": return (<>
{formatDate(
                                                                row.fechaFinalizacion,
                                                            )}
            </>);
            default: return "—";
        }
    };
    const psyRequestDelete = async (row) => {
        setPsyDelete(row); setPsyDeleteCode(""); setPsyDeleteStatus(""); setPsyDeleteExpires(null);
    };
    const psySendDeleteCode = async () => {
        if (!psyDelete || psyDeleteBusy) return;
        setPsyDeleteBusy(true); setPsyDeleteStatus("");
        try {
            await axios.post(`${import.meta.env.VITE_API_URL}/psychometric/dashboard/participants/${psyDelete.evaluationId}/delete-code`, {}, getConfigToken());
            setPsyDeleteExpires(Date.now() + 5*60*1000);
            setPsyDeleteStatus("Código enviado al correo del administrador. Válido durante 5 minutos.");
        } catch(e) { setPsyDeleteStatus(e.response?.data?.message || "No se pudo enviar el código."); }
        finally { setPsyDeleteBusy(false); }
    };
    const psyConfirmDelete = async () => {
        if (!psyDelete || psyDeleteBusy || !/^\d{6}$/.test(psyDeleteCode)) return;
        setPsyDeleteBusy(true); setPsyDeleteStatus("");
        try {
            await axios.post(`${import.meta.env.VITE_API_URL}/psychometric/dashboard/participants/${psyDelete.evaluationId}/confirm-delete`, {code:psyDeleteCode}, getConfigToken());
            setPsyDelete(null); setPsyDeleteCode(""); await loadDashboard();
        } catch(e) { setPsyDeleteStatus(e.response?.data?.message || "No se pudo eliminar la evaluación."); }
        finally { setPsyDeleteBusy(false); }
    };


    const [
        view,
        setView,
    ] =
        useState(
            "general",
        );

    const [
        selectedCompanyId,
        setSelectedCompanyId,
    ] = useState("");

    const [
        companyFilterSearch,
        setCompanyFilterSearch,
    ] = useState("");

    const [
        companyFilterOpen,
        setCompanyFilterOpen,
    ] = useState(false);

    const companyFilterRef =
        useRef(null);

    const [
        generatingCompanyPdfId,
        setGeneratingCompanyPdfId,
    ] = useState("");

    const [
        isDashboardFullscreen,
        setIsDashboardFullscreen,
    ] = useState(false);

    const [
        accessModal,
        setAccessModal,
    ] = useState({
        open: false,
        type: "confirm",
        companyId: "",
        companyName: "",
        nextActive: null,
        title: "",
        message: "",
    });

    const [
        organizationLinkModal,
        setOrganizationLinkModal,
    ] = useState({
        open: false,
        evaluationId: "",
        participantName: "",
        empresaId: "",
        seccionId: "",
        error: "",
    });

    /* =====================================================
       DATA
    ===================================================== */

    const kpis =
        summary?.kpis ||
        {};

    const analytical =
        analytics?.analytics ||
        {};

    const groupInterpretation =
        analytics?.groupInterpretation ||
        null;

    /* =====================================================
       BUSCADOR DE EMPRESAS
    ===================================================== */

    const companyFilterOptions =
        useMemo(
            () =>
                filterOptions
                    ?.empresas ||
                [],
            [
                filterOptions,
            ],
        );

    const filteredCompanyOptions =
        useMemo(
            () => {
                const search =
                    String(
                        companyFilterSearch ||
                        "",
                    )
                        .trim()
                        .toLowerCase();

                if (!search) {
                    return companyFilterOptions;
                }

                return companyFilterOptions.filter(
                    (item) =>
                        String(
                            item.nombre ||
                            "",
                        )
                            .toLowerCase()
                            .includes(
                                search,
                            ),
                );
            },
            [
                companyFilterOptions,
                companyFilterSearch,
            ],
        );

    useEffect(
        () => {
            if (!filters.empresaId) {
                setCompanyFilterSearch(
                    "",
                );
                return;
            }

            const selected =
                companyFilterOptions.find(
                    (item) =>
                        String(
                            item.id,
                        ) ===
                        String(
                            filters.empresaId,
                        ),
                );

            if (selected) {
                setCompanyFilterSearch(
                    selected.nombre ||
                    "",
                );
            }
        },
        [
            filters.empresaId,
            companyFilterOptions,
        ],
    );

    useEffect(
        () => {
            const handleClickOutside =
                (event) => {
                    if (
                        companyFilterRef.current &&
                        !companyFilterRef.current.contains(
                            event.target,
                        )
                    ) {
                        setCompanyFilterOpen(
                            false,
                        );
                    }
                };

            document.addEventListener(
                "mousedown",
                handleClickOutside,
            );

            return () => {
                document.removeEventListener(
                    "mousedown",
                    handleClickOutside,
                );
            };
        },
        [],
    );

    useEffect(
        () => {
            if (!accessModal.open) {
                return undefined;
            }

            const handleKeyDown =
                (event) => {
                    if (
                        event.key ===
                        "Escape"
                    ) {
                        closeAccessModal();
                    }
                };

            document.addEventListener(
                "keydown",
                handleKeyDown,
            );

            return () => {
                document.removeEventListener(
                    "keydown",
                    handleKeyDown,
                );
            };
        },
        [
            accessModal.open,
            accessModal.companyId,
            companyAccessAction,
        ],
    );

    useEffect(
        () => {
            if (!isDashboardFullscreen) {
                return undefined;
            }

            const handleFullscreenKeyDown =
                (event) => {
                    if (event.key === "Escape") {
                        setIsDashboardFullscreen(false);
                    }
                };

            document.body.classList.add(
                "psyDashBodyFullscreen",
            );

            document.addEventListener(
                "keydown",
                handleFullscreenKeyDown,
            );

            return () => {
                document.body.classList.remove(
                    "psyDashBodyFullscreen",
                );

                document.removeEventListener(
                    "keydown",
                    handleFullscreenKeyDown,
                );
            };
        },
        [isDashboardFullscreen],
    );

    const selectCompanyFilterOption = (
        item,
    ) => {
        setCompanyFilterSearch(
            item?.nombre || "",
        );

        setCompanyFilterOpen(
            false,
        );

        updateFilter(
            "empresaId",
            item?.id || "",
        );
    };

    const clearCompanyFilter = () => {
        setCompanyFilterSearch(
            "",
        );

        setCompanyFilterOpen(
            false,
        );

        updateFilter(
            "empresaId",
            "",
        );
    };

    /* =====================================================
       SECCIONES SEGÚN EMPRESA
    ===================================================== */

    const availableSections =
        useMemo(
            () => {
                const rows =
                    filterOptions
                        ?.secciones ||
                    [];

                if (
                    !filters.empresaId
                ) {
                    return rows;
                }

                return rows.filter(
                    (
                        item,
                    ) =>
                        String(
                            item.empresaId ||
                            "",
                        ) ===
                        String(
                            filters.empresaId,
                        ),
                );
            },
            [
                filterOptions,
                filters.empresaId,
            ],
        );

    /* =====================================================
       FILTROS CRUZADOS ACTIVOS
    ===================================================== */

    const activeCrossFilters =
        useMemo(
            () =>
                [
                    "genero",
                    "rangoEtario",
                    "animodo",
                    "comunicacion",
                    "cerebro",
                    "negociacion",
                    "vak",
                    "persistencia",
                    "productividad",
                    "personalidad",
                ].filter(
                    (key) =>
                        Boolean(
                            filters[
                            key
                            ],
                        ),
                ),

            [
                filters,
            ],
        );

    const evaluationTimeline =
        summary?.timeline
            ?.evaluaciones ||
        [];

    const paymentTimeline =
        summary?.timeline
            ?.pagos ||
        [];

    /* =====================================================
       CAMBIAR VISTA AL FILTRAR EMPRESA
    ===================================================== */

    const handleCompanyFilter = (
        companyId,
    ) => {
        setFilterValue(
            "empresaId",
            companyId,
        );

        setSelectedCompanyId(
            companyId,
        );

        setView(
            "resultados",
        );
    };

    const handleCompanyOpen = async (
        companyId,
    ) => {
        setSelectedCompanyId(
            companyId,
        );

        clearCompanyAccessFeedback();

        try {
            await loadCompanyAccessStatus(
                companyId,
            );
        } catch {
            // El hook ya administra el mensaje de error.
        }
    };

    const handleCompanyClose = () => {
        setSelectedCompanyId(
            "",
        );

        clearCompanyAccessFeedback();
    };

    useEffect(() => {
        if (!selectedCompanyId) return;
        const onEscape = (event) => {
            if (event.key === "Escape") handleCompanyClose();
        };
        window.addEventListener("keydown", onEscape);
        return () => window.removeEventListener("keydown", onEscape);
    }, [selectedCompanyId]);

    /* =====================================================
       VINCULAR PARTICIPANTE A EMPRESA / SECCIÓN
    ===================================================== */

    const openOrganizationLinkModal = (
        row,
    ) => {
        setOrganizationLinkModal({
            open: true,
            evaluationId:
                row?.evaluationId || "",
            participantName:
                row?.participante
                    ?.nombreCompleto ||
                "Participante",
            empresaId:
                row?.empresa?.id || "",
            seccionId:
                row?.seccion?.id || "",
            error: "",
        });
    };

    const closeOrganizationLinkModal = () => {
        if (
            linkingParticipantOrganization
        ) {
            return;
        }

        setOrganizationLinkModal({
            open: false,
            evaluationId: "",
            participantName: "",
            empresaId: "",
            seccionId: "",
            error: "",
        });
    };

    const organizationLinkSections =
        useMemo(
            () => {
                const rows =
                    filterOptions
                        ?.secciones ||
                    [];

                if (
                    !organizationLinkModal
                        .empresaId
                ) {
                    return [];
                }

                return rows.filter(
                    (item) =>
                        String(
                            item.empresaId ||
                            "",
                        ) ===
                        String(
                            organizationLinkModal
                                .empresaId,
                        ),
                );
            },
            [
                filterOptions,
                organizationLinkModal
                    .empresaId,
            ],
        );

    const saveOrganizationLink = async () => {
        if (
            !organizationLinkModal
                .empresaId
        ) {
            setOrganizationLinkModal(
                (prev) => ({
                    ...prev,
                    error:
                        "Selecciona una empresa.",
                }),
            );
            return;
        }

        if (
            !organizationLinkModal
                .seccionId
        ) {
            setOrganizationLinkModal(
                (prev) => ({
                    ...prev,
                    error:
                        "Selecciona una sección.",
                }),
            );
            return;
        }

        try {
            await linkParticipantOrganization({
                evaluationId:
                    organizationLinkModal
                        .evaluationId,
                empresaId:
                    organizationLinkModal
                        .empresaId,
                seccionId:
                    organizationLinkModal
                        .seccionId,
            });

            setOrganizationLinkModal({
                open: false,
                evaluationId: "",
                participantName: "",
                empresaId: "",
                seccionId: "",
                error: "",
            });
        } catch (err) {
            setOrganizationLinkModal(
                (prev) => ({
                    ...prev,
                    error:
                        err?.message ||
                        "No fue posible guardar la vinculación.",
                }),
            );
        }
    };

    const handleSendCompanyAccess = (
        companyId,
    ) => {
        if (!companyId) {
            return;
        }

        const company =
            (
                organizations
                    ?.companies ||
                []
            ).find(
                (item) =>
                    String(
                        item.id,
                    ) ===
                    String(
                        companyId,
                    ),
            );

        const companyName =
            company?.nombre ||
            selectedCompany?.nombre ||
            "esta empresa";

        const accessData =
            companyAccess[
                companyId
            ]?.access;

        const isResend =
            Boolean(
                accessData?.exists,
            );

        setAccessModal({
            open: true,
            type: "send",
            companyId,
            companyName,
            nextActive: null,
            title:
                isResend
                    ? "Generar un nuevo enlace"
                    : "Enviar acceso empresarial",
            message:
                isResend
                    ? `Se generará un nuevo enlace de acceso para ${companyName} y se enviará al correo registrado de la empresa. Los enlaces anteriores quedarán deshabilitados.`
                    : `Se generará el enlace de acceso empresarial para ${companyName} y se enviará al correo registrado de la empresa.`,
        });
    };

    const confirmSendCompanyAccess = async () => {
        const companyId =
            accessModal.companyId;

        if (!companyId) {
            return;
        }

        try {
            await sendCompanyAccess(
                companyId,
            );

            setAccessModal({
                open: false,
                type: "confirm",
                companyId: "",
                companyName: "",
                nextActive: null,
                title: "",
                message: "",
            });
        } catch {
            // El hook ya administra el mensaje de error.
        }
    };

    const closeAccessModal = () => {
        if (
            accessModal.companyId &&
            companyAccessAction?.endsWith(
                `:${accessModal.companyId}`,
            )
        ) {
            return;
        }

        setAccessModal({
            open: false,
            type: "confirm",
            companyId: "",
            companyName: "",
            nextActive: null,
            title: "",
            message: "",
        });
    };

    const handleToggleCompanyAccess = (
        companyId,
    ) => {
        if (!companyId) {
            return;
        }

        const accessData =
            companyAccess[
                companyId
            ]?.access;

        const company =
            (
                organizations
                    ?.companies ||
                []
            ).find(
                (item) =>
                    String(
                        item.id,
                    ) ===
                    String(
                        companyId,
                    ),
            );

        const companyName =
            company?.nombre ||
            selectedCompany?.nombre ||
            "esta empresa";

        if (!accessData?.exists) {
            setAccessModal({
                open: true,
                type: "info",
                companyId,
                companyName,
                nextActive: null,
                title:
                    "Acceso aún no generado",
                message:
                    `La empresa ${companyName} todavía no tiene un enlace de acceso. Primero utiliza “Enviar acceso” para generar y enviar el enlace al correo registrado.`,
            });

            return;
        }

        const nextActive =
            !accessData.activo;

        setAccessModal({
            open: true,
            type:
                nextActive
                    ? "activate"
                    : "deactivate",
            companyId,
            companyName,
            nextActive,
            title:
                nextActive
                    ? "Activar acceso empresarial"
                    : "Desactivar acceso empresarial",
            message:
                nextActive
                    ? `¿Deseas activar nuevamente el acceso de ${companyName}? El enlace empresarial volverá a estar disponible inmediatamente.`
                    : `¿Deseas desactivar el acceso de ${companyName}? El enlace dejará de funcionar inmediatamente hasta que vuelvas a activarlo.`,
        });
    };

    const confirmToggleCompanyAccess = async () => {
        const {
            companyId,
            nextActive,
        } =
            accessModal;

        if (
            !companyId ||
            typeof nextActive !==
                "boolean"
        ) {
            return;
        }

        try {
            await setCompanyAccessActive(
                companyId,
                nextActive,
            );

            setAccessModal({
                open: false,
                type: "confirm",
                companyId: "",
                companyName: "",
                nextActive: null,
                title: "",
                message: "",
            });
        } catch {
            // El hook ya administra el mensaje de error.
        }
    };

    /* =====================================================
       GENERAR INFORME EMPRESARIAL PDF

       Utiliza exactamente el mismo generador empresarial
       conectado en el backend administrativo:

       GET /psychometric/dashboard/organizations/:empresaId/pdf
    ===================================================== */

    const handleGenerateCompanyPdf = async (
        companyId,
    ) => {
        if (!companyId) {
            return;
        }

        if (
            generatingCompanyPdfId
        ) {
            return;
        }

        setGeneratingCompanyPdfId(
            companyId,
        );

        try {
            const response =
                await axios.get(
                    `${API_URL}/psychometric/dashboard/organizations/${companyId}/pdf?lang=${encodeURIComponent(language)}`,
                    {
                        ...getConfigToken(),

                        responseType:
                            "blob",
                    },
                );

            const pdfBlob =
                new Blob(
                    [
                        response.data,
                    ],
                    {
                        type:
                            "application/pdf",
                    },
                );

            const pdfUrl =
                window.URL.createObjectURL(
                    pdfBlob,
                );

            const pdfWindow =
                window.open(
                    pdfUrl,
                    "_blank",
                    "noopener,noreferrer",
                );

            /*
             * Algunos navegadores pueden bloquear window.open
             * si la respuesta tardó. En ese caso se descarga
             * directamente el mismo PDF.
             */
            if (!pdfWindow) {
                const link =
                    document.createElement(
                        "a",
                    );

                link.href =
                    pdfUrl;

                link.download =
                    `informe-empresarial-${companyId}.pdf`;

                document.body.appendChild(
                    link,
                );

                link.click();

                link.remove();
            }

            window.setTimeout(
                () => {
                    window.URL.revokeObjectURL(
                        pdfUrl,
                    );
                },
                60000,
            );
        } catch (error) {
            console.error(
                "Error generando informe empresarial:",
                error,
            );

            const message =
                error?.response?.data
                    ?.message ||
                "No fue posible generar el informe empresarial.";

            window.alert(
                message,
            );
        } finally {
            setGeneratingCompanyPdfId(
                "",
            );
        }
    };

    /* =====================================================
       FILTRAR SECCIÓN
    ===================================================== */

    const handleSectionFilter = (
        companyId,
        sectionId,
    ) => {
        selectCompanySection(
            companyId,
            sectionId,
        );

        setSelectedCompanyId(
            companyId,
        );

        setView(
            "resultados",
        );
    };

    const selectedCompany =
        useMemo(
            () =>
                (
                    organizations
                        ?.companies ||
                    []
                ).find(
                    (company) =>
                        String(
                            company.id,
                        ) ===
                        String(
                            selectedCompanyId,
                        ),
                ) ||
                null,
            [
                organizations,
                selectedCompanyId,
            ],
        );


    const selectedCompanyAccess =
        selectedCompanyId
            ? companyAccess[
                selectedCompanyId
            ]?.access
            : null;

    const selectedCompanyActionBusy =
        Boolean(
            selectedCompanyId &&
            companyAccessAction?.endsWith(
                `:${selectedCompanyId}`,
            ),
        );

    return (
        <section
            className={`psyDash ${
                isDashboardFullscreen
                    ? "psyDash--fullscreen"
                    : ""
            }`}
        >

            {/* ===================================================
          HERO
      =================================================== */}

            <header className="psyDashHero">

                <div>
                    <span className="psyDashHero__eyebrow">
                        Proyecto Pensar
                        {" · "}
                        iDr.Mind
                    </span>

                    <h1>
                        {t("Dashboard psicométrico")}
                    </h1>

                    <p>
                        {t("Resultados individuales y organizacionales con filtros cruzados por empresa, sección, período y dimensión psicométrica.")}
                    </p>
                </div>

                <div className="psyDashHero__actions">

                    <button
                        type="button"
                        className="psyDashBtn psyDashBtn--ghost"
                        onClick={
                            clearFilters
                        }
                    >
                        Limpiar filtros
                    </button>

                    <button
                        type="button"
                        className="psyDashBtn psyDashBtn--fullscreen"
                        onClick={() =>
                            setIsDashboardFullscreen(
                                (current) =>
                                    !current,
                            )
                        }
                        title={
                            isDashboardFullscreen
                                ? "Salir de pantalla completa"
                                : "Ver dashboard en pantalla completa"
                        }
                    >
                        <span
                            className="psyDashFullscreenIcon"
                            aria-hidden="true"
                        >
                            {isDashboardFullscreen
                                ? "↙"
                                : "⛶"}
                        </span>

                        {isDashboardFullscreen
                            ? "Salir de pantalla completa"
                            : "Pantalla completa"}
                    </button>

                    <button
                        type="button"
                        className="psyDashBtn"
                        onClick={
                            loadDashboard
                        }
                        disabled={
                            loading
                        }
                    >
                        {loading
                            ? "Actualizando..."
                            : "Actualizar"}
                    </button>

                </div>
            </header>

            {/* ===================================================
          VISTAS
      =================================================== */}

            <nav
                className="psyDashViews"
                aria-label={t("Vistas del dashboard")}
            >
                {[
                    [
                        "general",
                        "Resumen",
                    ],

                    [
                        "resultados",
                        "Resultados",
                    ],

                    [
                        "organizaciones",
                        "Empresas y secciones",
                    ],

                    [
                        "personas",
                        "Participantes",
                    ],
                ].map(
                    ([
                        key,
                        label,
                    ]) => (
                        <button
                            key={
                                key
                            }
                            type="button"
                            className={
                                view ===
                                    key
                                    ? "active"
                                    : ""
                            }
                            onClick={() =>
                                setView(
                                    key,
                                )
                            }
                        >
                            {t(label)}
                        </button>
                    ),
                )}
            </nav>

            {/* ===================================================
          FILTROS ESTRUCTURALES
      =================================================== */}

            <section className="psyDashFilters">

                <div className="psyDashFilter">
                    <label>
                        {t("Desde")}
                    </label>

                    <input
                        type="date"
                        value={
                            filters.fechaDesde
                        }
                        onChange={(
                            event,
                        ) =>
                            updateFilter(
                                "fechaDesde",
                                event
                                    .target
                                    .value,
                            )
                        }
                    />
                </div>

                <div className="psyDashFilter">
                    <label>
                        {t("Hasta")}
                    </label>

                    <input
                        type="date"
                        value={
                            filters.fechaHasta
                        }
                        onChange={(
                            event,
                        ) =>
                            updateFilter(
                                "fechaHasta",
                                event
                                    .target
                                    .value,
                            )
                        }
                    />
                </div>

                <div
                    className="psyDashFilter psyDashCompanySearchFilter"
                    ref={companyFilterRef}
                >
                    <label>
                        {t("Empresa")}
                    </label>

                    <div className="psyDashCompanySearch">
                        <div className="psyDashCompanySearch__control">
                            <input
                                type="text"
                                value={
                                    companyFilterSearch
                                }
                                placeholder={t("Todas / buscar empresa...")}
                                autoComplete="off"
                                onFocus={() =>
                                    setCompanyFilterOpen(
                                        true,
                                    )
                                }
                                onClick={() =>
                                    setCompanyFilterOpen(
                                        true,
                                    )
                                }
                                onChange={(
                                    event,
                                ) => {
                                    const value =
                                        event
                                            .target
                                            .value;

                                    setCompanyFilterSearch(
                                        value,
                                    );

                                    setCompanyFilterOpen(
                                        true,
                                    );

                                    /*
                                     * Si el usuario empieza a escribir
                                     * sobre una empresa ya seleccionada,
                                     * quitamos el ID hasta que elija una
                                     * sugerencia válida.
                                     */
                                    if (
                                        filters.empresaId
                                    ) {
                                        updateFilter(
                                            "empresaId",
                                            "",
                                        );
                                    }
                                }}
                                aria-expanded={
                                    companyFilterOpen
                                }
                                aria-autocomplete="list"
                            />

                            {companyFilterSearch && (
                                <button
                                    type="button"
                                    className="psyDashCompanySearch__clear"
                                    onClick={
                                        clearCompanyFilter
                                    }
                                    title={t("Quitar empresa")}
                                    aria-label={t("Quitar empresa")}
                                >
                                    ×
                                </button>
                            )}

                            <button
                                type="button"
                                className="psyDashCompanySearch__toggle"
                                onClick={() =>
                                    setCompanyFilterOpen(
                                        (
                                            previous,
                                        ) =>
                                            !previous,
                                    )
                                }
                                aria-label={t("Abrir empresas")}
                            >
                                ▾
                            </button>
                        </div>

                        {companyFilterOpen && (
                            <div
                                className="psyDashCompanySearch__dropdown"
                                role="listbox"
                            >
                                <button
                                    type="button"
                                    className={`psyDashCompanySearch__option ${
                                        !filters.empresaId
                                            ? "active"
                                            : ""
                                    }`}
                                    onMouseDown={(
                                        event,
                                    ) =>
                                        event.preventDefault()
                                    }
                                    onClick={
                                        clearCompanyFilter
                                    }
                                >
                                    <span>
                                        {t("Todas las empresas")}
                                    </span>

                                    {!filters.empresaId && (
                                        <strong>
                                            ✓
                                        </strong>
                                    )}
                                </button>

                                {filteredCompanyOptions.length >
                                0 ? (
                                    filteredCompanyOptions.map(
                                        (
                                            item,
                                        ) => (
                                            <button
                                                key={
                                                    item.id
                                                }
                                                type="button"
                                                role="option"
                                                aria-selected={
                                                    String(
                                                        filters.empresaId ||
                                                        "",
                                                    ) ===
                                                    String(
                                                        item.id,
                                                    )
                                                }
                                                className={`psyDashCompanySearch__option ${
                                                    String(
                                                        filters.empresaId ||
                                                        "",
                                                    ) ===
                                                    String(
                                                        item.id,
                                                    )
                                                        ? "active"
                                                        : ""
                                                }`}
                                                onMouseDown={(
                                                    event,
                                                ) =>
                                                    event.preventDefault()
                                                }
                                                onClick={() =>
                                                    selectCompanyFilterOption(
                                                        item,
                                                    )
                                                }
                                            >
                                                <span>
                                                    {
                                                        item.nombre
                                                    }
                                                </span>

                                                {String(
                                                    filters.empresaId ||
                                                    "",
                                                ) ===
                                                    String(
                                                        item.id,
                                                    ) && (
                                                    <strong>
                                                        ✓
                                                    </strong>
                                                )}
                                            </button>
                                        ),
                                    )
                                ) : (
                                    <div className="psyDashCompanySearch__empty">
                                        {t("No se encontraron empresas")}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>

                <div className="psyDashFilter">
                    <label>
                        {t("Sección")}
                    </label>

                    <select
                        value={
                            filters.seccionId
                        }
                        disabled={
                            filters.empresaId &&
                            !availableSections.length
                        }
                        onChange={(
                            event,
                        ) =>
                            updateFilter(
                                "seccionId",
                                event
                                    .target
                                    .value,
                            )
                        }
                    >
                        <option value="">
                            Todas
                        </option>

                        {availableSections.map(
                            (
                                item,
                            ) => (
                                <option
                                    key={
                                        item.id
                                    }
                                    value={
                                        item.id
                                    }
                                >
                                    {
                                        item.nombre
                                    }
                                </option>
                            ),
                        )}
                    </select>
                </div>

                <div className="psyDashFilter">
                    <label>
                        Test
                    </label>

                    <select
                        value={
                            filters.testId
                        }
                        onChange={(
                            event,
                        ) =>
                            updateFilter(
                                "testId",
                                event
                                    .target
                                    .value,
                            )
                        }
                    >
                        <option value="">
                            {t("Todos")}
                        </option>

                        {(
                            filterOptions
                                ?.tests ||
                            []
                        ).map(
                            (
                                item,
                            ) => (
                                <option
                                    key={
                                        item.id
                                    }
                                    value={
                                        item.id
                                    }
                                >
                                    {
                                        item.nombre
                                    }

                                    {item.version
                                        ? ` v${item.version}`
                                        : ""}
                                </option>
                            ),
                        )}
                    </select>
                </div>

                <div className="psyDashFilter">
                    <label>
                        {t("Tipo participante")}
                    </label>

                    <select
                        value={
                            filters.tipoParticipante
                        }
                        onChange={(
                            event,
                        ) =>
                            updateFilter(
                                "tipoParticipante",
                                event
                                    .target
                                    .value,
                            )
                        }
                    >
                        <option value="">
                            {t("Todos")}
                        </option>

                        <option value="empresa">
                            {t("Empresa")}
                        </option>

                        <option value="individual">
                            {t("Individual")}
                        </option>
                    </select>
                </div>

            </section>

            {/* ===================================================
          FILTROS CRUZADOS
      =================================================== */}

            {activeCrossFilters.length >
                0 && (
                    <div className="psyDashChips">

                        <span>
                            {t("Filtros de resultado:")}
                        </span>

                        {activeCrossFilters.map(
                            (
                                key,
                            ) => (
                                <button
                                    key={
                                        key
                                    }
                                    type="button"
                                    onClick={() =>
                                        updateFilter(
                                            key,
                                            filters[
                                            key
                                            ],
                                        )
                                    }
                                >
                                    {t(LABELS[key])}
                                    :
                                    {" "}

                                    <strong>
                                        {
                                            getDisplayValue(
                                                key,
                                                filters[
                                                key
                                                ],
                                            )
                                        }
                                    </strong>

                                    {" ×"}
                                </button>
                            ),
                        )}

                    </div>
                )}

            {/* ===================================================
          ERROR
      =================================================== */}

            {error && (
                <div className="psyDashError">
                    {error}
                </div>
            )}

            {/* ===================================================
          LOADING INICIAL
      =================================================== */}

            {loading &&
                !summary ? (
                <div className="psyDashLoading">

                    <div className="psyDashSpinner" />

                    <p>
                        {t("Cargando información psicométrica...")}
                    </p>

                </div>
            ) : (
                <>

                    {/* =================================================
              RESUMEN
          ================================================= */}

                    {view ===
                        "general" && (
                            <>

                                {/* =============================================
                  KPIs
              ============================================= */}

                                <section className="psyDashKpis">

                                    <article>
                                        <span>
                                            {t("Evaluaciones")}
                                        </span>

                                        <strong>
                                            {
                                                kpis.evaluaciones ??
                                                0
                                            }
                                        </strong>

                                        <small>
                                            {
                                                kpis.completadas ??
                                                0
                                            }{" "}
                                            {t("completadas")}
                                        </small>
                                    </article>

                                    <article>
                                        <span>
                                            {t("Inscripciones")}
                                        </span>

                                        <strong>
                                            {
                                                kpis.inscripciones ??
                                                0
                                            }
                                        </strong>

                                        <small>
                                            {
                                                kpis.tasaFinalizacion ??
                                                0
                                            }
                                            {t("% finalización")}
                                        </small>
                                    </article>

                                    <article>
                                        <span>
                                            {t("Empresariales")}
                                        </span>

                                        <strong>
                                            {
                                                kpis.empresariales ??
                                                0
                                            }
                                        </strong>

                                        <small>
                                            {
                                                kpis.empresas ??
                                                0
                                            }{" "}
                                            {t("empresas")}
                                        </small>
                                    </article>

                                    <article>
                                        <span>
                                            {t("Individuales")}
                                        </span>

                                        <strong>
                                            {
                                                kpis.individuales ??
                                                0
                                            }
                                        </strong>

                                        <small>
                                            {
                                                kpis.secciones ??
                                                0
                                            }{" "}
                                            {t("secciones")}
                                        </small>
                                    </article>

                                    <article>
                                        <span>
                                            {t("Pagos verificados")}
                                        </span>

                                        <strong>
                                            {
                                                kpis.pagosVerificados ??
                                                0
                                            }
                                        </strong>

                                        <small>
                                            {
                                                kpis.tasaPagoVerificado ??
                                                0
                                            }
                                            {t("% verificados")}
                                        </small>
                                    </article>

                                    <article>
                                        <span>
                                            {t("Recaudado")}
                                        </span>

                                        <strong>
                                            {formatMoney(
                                                kpis.recaudado,
                                            )}
                                        </strong>

                                        <small>
                                            {formatMoney(
                                                kpis.valorRegistrado,
                                            )}{" "}
                                            {t("registrado")}
                                        </small>
                                    </article>

                                    <article>
                                        <span>
                                            {t("En progreso")}
                                        </span>

                                        <strong>
                                            {
                                                kpis.enProgreso ??
                                                0
                                            }
                                        </strong>

                                        <small>
                                            {
                                                kpis.habilitadas ??
                                                0
                                            }{" "}
                                            {t("habilitadas")}
                                        </small>
                                    </article>

                                    <article>
                                        <span>
                                            {t("Resultados liberados")}
                                        </span>

                                        <strong>
                                            {
                                                kpis.resultadosLiberados ??
                                                0
                                            }
                                        </strong>

                                        <small>
                                            {
                                                kpis.pagosPendientes ??
                                                0
                                            }{" "}
                                            {t("pagos pendientes")}
                                        </small>
                                    </article>

                                </section>

                                {/* =============================================
                  EVOLUTIVOS
              ============================================= */}

                                <section className="psyDashTwoCols">

                                    <article className="psyDashPanel">

                                        <div className="psyDashPanel__header">
                                            <div>
                                                <span className="psyDashEyebrow">
                                                    {t("Tendencia")}
                                                </span>

                                                <h3>
                                                    {t("Evaluaciones por día")}
                                                </h3>
                                            </div>
                                        </div>

                                        <div className="psyDashChart psyDashChart--large">

                                            <ResponsiveContainer
                                                width="100%"
                                                height="100%"
                                            >
                                                <LineChart
                                                    data={
                                                        evaluationTimeline
                                                    }
                                                    margin={{
                                                        top: 24,
                                                        right: 18,
                                                        left: 0,
                                                        bottom: 8,
                                                    }}
                                                >

                                                    <CartesianGrid
                                                        strokeDasharray="3 3"
                                                        vertical={
                                                            false
                                                        }
                                                    />

                                                    <XAxis
                                                        dataKey="fecha"
                                                    />

                                                    <YAxis
                                                        allowDecimals={
                                                            false
                                                        }
                                                    />

                                                    <Tooltip />

                                                    <Legend />

                                                    <Line
                                                        type="monotone"
                                                        dataKey="evaluaciones"
                                                        name={t("Evaluaciones")}
                                                        stroke="#173a8a"
                                                        strokeWidth={
                                                            3
                                                        }
                                                        dot={{
                                                            r: 4,
                                                        }}
                                                    >
                                                        <LabelList
                                                            dataKey="evaluaciones"
                                                            position="top"
                                                            fill="#344054"
                                                            fontSize={11}
                                                            fontWeight={800}
                                                        />
                                                    </Line>

                                                    <Line
                                                        type="monotone"
                                                        dataKey="completadas"
                                                        name={t("Completadas")}
                                                        stroke="#079455"
                                                        strokeWidth={
                                                            2
                                                        }
                                                        dot={{
                                                            r: 3,
                                                        }}
                                                    >
                                                        <LabelList
                                                            dataKey="completadas"
                                                            position="bottom"
                                                            fill="#344054"
                                                            fontSize={11}
                                                            fontWeight={800}
                                                        />
                                                    </Line>

                                                </LineChart>
                                            </ResponsiveContainer>

                                        </div>
                                    </article>

                                    <article className="psyDashPanel">

                                        <div className="psyDashPanel__header">
                                            <div>
                                                <span className="psyDashEyebrow">
                                                    {t("Recaudación")}
                                                </span>

                                                <h3>
                                                    {t("Pagos por día")}
                                                </h3>
                                            </div>
                                        </div>

                                        <div className="psyDashChart psyDashChart--large">

                                            <ResponsiveContainer
                                                width="100%"
                                                height="100%"
                                            >
                                                <BarChart
                                                    data={
                                                        paymentTimeline
                                                    }
                                                    margin={{
                                                        top: 28,
                                                        right: 18,
                                                        left: 0,
                                                        bottom: 8,
                                                    }}
                                                >

                                                    <CartesianGrid
                                                        strokeDasharray="3 3"
                                                        vertical={
                                                            false
                                                        }
                                                    />

                                                    <XAxis
                                                        dataKey="fecha"
                                                    />

                                                    <YAxis />

                                                    <Tooltip
                                                        formatter={(
                                                            value,
                                                            name,
                                                        ) =>
                                                            name.includes(
                                                                "Valor",
                                                            )
                                                                ? formatMoney(
                                                                    value,
                                                                )
                                                                : value
                                                        }
                                                    />

                                                    <Legend />

                                                    <Bar
                                                        dataKey="valorRegistrado"
                                                        name={t("Valor registrado")}
                                                        fill="#9bb4df"
                                                        radius={[
                                                            6,
                                                            6,
                                                            0,
                                                            0,
                                                        ]}
                                                    >
                                                        <LabelList
                                                            dataKey="valorRegistrado"
                                                            position="top"
                                                            formatter={(value) =>
                                                                formatMoney(value)
                                                            }
                                                            fill="#344054"
                                                            fontSize={10}
                                                            fontWeight={800}
                                                        />
                                                    </Bar>

                                                    <Bar
                                                        dataKey="valorVerificado"
                                                        name={t("Valor verificado")}
                                                        fill="#173a8a"
                                                        radius={[
                                                            6,
                                                            6,
                                                            0,
                                                            0,
                                                        ]}
                                                    >
                                                        <LabelList
                                                            dataKey="valorVerificado"
                                                            position="top"
                                                            formatter={(value) =>
                                                                formatMoney(value)
                                                            }
                                                            fill="#344054"
                                                            fontSize={10}
                                                            fontWeight={800}
                                                        />
                                                    </Bar>

                                                </BarChart>
                                            </ResponsiveContainer>

                                        </div>
                                    </article>

                                </section>

                                {/* =============================================
                  PRINCIPALES DISTRIBUCIONES
              ============================================= */}

                                <section className="psyDashThreeCols">

                                    <DistributionChart
                                        title={t("Comunicación")}
                                        filterKey="comunicacion"
                                        distribution={
                                            analytical
                                                .comunicacion
                                                ?.distribution
                                        }
                                        activeValue={
                                            filters.comunicacion
                                        }
                                        onSelect={
                                            updateFilter
                                        }
                                        type="pie"
                                    />

                                    <DistributionChart
                                        title={t("Tipo de cerebro")}
                                        filterKey="cerebro"
                                        distribution={
                                            analytical
                                                .cerebro
                                                ?.distribution
                                        }
                                        activeValue={
                                            filters.cerebro
                                        }
                                        onSelect={
                                            updateFilter
                                        }
                                    />

                                    <DistributionChart
                                        title={t("Productividad")}
                                        filterKey="productividad"
                                        distribution={
                                            analytical
                                                .productividad
                                                ?.distribution
                                        }
                                        activeValue={
                                            filters.productividad
                                        }
                                        onSelect={
                                            updateFilter
                                        }
                                    />

                                </section>

                            </>
                        )}

                    {/* =================================================
              RESULTADOS
          ================================================= */}

                    {view ===
                        "resultados" && (
                            <>

                                <section className="psyDashResultsGrid psyDashResultsGrid--demographic">

                                    <DistributionChart
                                        title={t("Género")}
                                        subtitle={t("Distribución de participantes por género.")}
                                        filterKey="genero"
                                        distribution={
                                            analytical
                                                .genero
                                                ?.distribution
                                        }
                                        activeValue={
                                            filters.genero
                                        }
                                        onSelect={
                                            updateFilter
                                        }
                                        type="pie"
                                    />

                                    <DistributionChart
                                        title={t("Rango etario")}
                                        subtitle={t("Edad calculada a la fecha de finalización de la evaluación.")}
                                        filterKey="rangoEtario"
                                        distribution={
                                            analytical
                                                .rangoEtario
                                                ?.distribution
                                        }
                                        activeValue={
                                            filters.rangoEtario
                                        }
                                        onSelect={
                                            updateFilter
                                        }
                                    />

                                </section>

                                <section className="psyDashResultsGrid">

                                    <DistributionChart
                                        title={t("Animodo")}
                                        subtitle={t("Los resultados intermedios se agrupan como CAMALEON.")}
                                        filterKey="animodo"
                                        distribution={
                                            analytical
                                                .animodo
                                                ?.distribution
                                        }
                                        activeValue={
                                            filters.animodo
                                        }
                                        onSelect={
                                            updateFilter
                                        }
                                    />

                                    <DistributionChart
                                        title={t("Colores de la comunicación")}
                                        filterKey="comunicacion"
                                        distribution={
                                            analytical
                                                .comunicacion
                                                ?.distribution
                                        }
                                        activeValue={
                                            filters.comunicacion
                                        }
                                        onSelect={
                                            updateFilter
                                        }
                                        type="pie"
                                    />

                                    <DistributionChart
                                        title={t("Tipos de cerebro")}
                                        filterKey="cerebro"
                                        distribution={
                                            analytical
                                                .cerebro
                                                ?.distribution
                                        }
                                        activeValue={
                                            filters.cerebro
                                        }
                                        onSelect={
                                            updateFilter
                                        }
                                    />

                                    <DistributionChart
                                        title="Forma negociadora"
                                        filterKey="negociacion"
                                        distribution={
                                            analytical
                                                .negociacion
                                                ?.distribution
                                        }
                                        activeValue={
                                            filters.negociacion
                                        }
                                        onSelect={
                                            updateFilter
                                        }
                                        type="pie"
                                    />

                                    <DistributionChart
                                        title="VAK"
                                        filterKey="vak"
                                        distribution={
                                            analytical
                                                .vak
                                                ?.distribution
                                        }
                                        activeValue={
                                            filters.vak
                                        }
                                        onSelect={
                                            updateFilter
                                        }
                                    />

                                    <DistributionChart
                                        title={t("Persistencia")}
                                        filterKey="persistencia"
                                        distribution={
                                            analytical
                                                .persistencia
                                                ?.distribution
                                        }
                                        activeValue={
                                            filters.persistencia
                                        }
                                        onSelect={
                                            updateFilter
                                        }
                                        type="pie"
                                    />

                                    <DistributionChart
                                        title={t("Índice de productividad personal")}
                                        subtitle="A: Élite Productiva · B: Alto Desempeño · C: Productividad Estratégica · D: Productividad Consolidada · E: Productividad Emergente · F: Potencial Productivo"
                                        filterKey="productividad"
                                        distribution={
                                            analytical
                                                .productividad
                                                ?.distribution
                                        }
                                        activeValue={
                                            filters.productividad
                                        }
                                        onSelect={
                                            updateFilter
                                        }
                                    />

                                    <DistributionChart
                                        title={t("Personalidad")}
                                        filterKey="personalidad"
                                        distribution={
                                            analytical
                                                .personalidad
                                                ?.distribution
                                        }
                                        activeValue={
                                            filters.personalidad
                                        }
                                        onSelect={
                                            updateFilter
                                        }
                                    />

                                </section>

                                {/* =============================================
                  PROMEDIOS NUMÉRICOS
              ============================================= */}

                                <section className="psyDashResultsGrid psyDashResultsGrid--averages">

                                    <AverageValuesChart
                                        title={t("Promedio de comunicación")}
                                        dimension="comunicacion"
                                        values={
                                            analytical
                                                .comunicacion
                                                ?.averagePercentages
                                        }
                                        suffix="%"
                                    />

                                    <AverageValuesChart
                                        title={t("Promedio de tipos de cerebro")}
                                        dimension="cerebro"
                                        values={
                                            analytical
                                                .cerebro
                                                ?.averagePercentages
                                        }
                                        suffix="%"
                                    />

                                    <AverageValuesChart
                                        title={t("Promedio VAK")}
                                        dimension="vak"
                                        values={
                                            analytical
                                                .vak
                                                ?.averagePercentages
                                        }
                                        suffix="%"
                                    />

                                    <GroupInterpretationPanel
                                        interpretation={
                                            groupInterpretation
                                        }
                                    />

                                </section>

                                {/* =============================================
                  PROMEDIOS SIMPLES
              ============================================= */}

                                <section className="psyDashMetricStrip">

                                    <article>
                                        <span>
                                            {t("Negociación promedio")}
                                        </span>

                                        <strong>
                                            {
                                                analytical
                                                    .negociacion
                                                    ?.promedioPuntaje ??
                                                0
                                            }
                                        </strong>

                                        <small>
                                            puntos
                                        </small>
                                    </article>

                                    <article>
                                        <span>
                                            {t("Persistencia promedio")}
                                        </span>

                                        <strong>
                                            {
                                                analytical
                                                    .persistencia
                                                    ?.promedioPuntaje ??
                                                0
                                            }
                                        </strong>

                                        <small>
                                            de 4
                                        </small>
                                    </article>

                                    <article>
                                        <span>
                                            {t("Productividad promedio")}
                                        </span>

                                        <strong>
                                            {
                                                analytical
                                                    .productividad
                                                    ?.promedioPorcentaje ??
                                                0
                                            }
                                            %
                                        </strong>

                                        <small>
                                            {t("índice general")}
                                        </small>
                                    </article>

                                    <article>
                                        <span>
                                            {t("Resultados analizados")}
                                        </span>

                                        <strong>
                                            {
                                                analytical
                                                    .totalResultados ??
                                                0
                                            }
                                        </strong>

                                        <small>
                                            personas
                                        </small>
                                    </article>

                                </section>

                            </>
                        )}

                    {/* =================================================
              ORGANIZACIONES
          ================================================= */}

                    {view ===
                        "organizaciones" && (
                            <section className="psyDashOrganizations">

                                {(companyAccessMessage ||
                                    companyAccessError) && (
                                        <div
                                            className={
                                                companyAccessError
                                                    ? "psyDashCompanyFeedback psyDashCompanyFeedback--error"
                                                    : "psyDashCompanyFeedback psyDashCompanyFeedback--success"
                                            }
                                        >
                                            {companyAccessError ||
                                                companyAccessMessage}
                                        </div>
                                    )}

                                {selectedCompany && (
                                    <div className="psyDashCompanyModalOverlay" onMouseDown={(event) => {
                                        if (event.target === event.currentTarget) handleCompanyClose();
                                    }}>
                                    <article className="psyDashCompany psyDashCompany--selected psyDashCompanyModal" role="dialog" aria-modal="true" aria-label={`Detalle empresarial: ${selectedCompany.nombre}`}>
                                        <button type="button" className="psyDashCompanyModalClose" onClick={handleCompanyClose} title={t("Cerrar ventana")} aria-label={t("Cerrar ventana")}>×</button>
                                        <header>
                                            <div>
                                                <span className="psyDashEyebrow">
                                                    {t("Vista empresarial")}
                                                </span>

                                                <h3>
                                                    {selectedCompany.nombre}
                                                </h3>

                                                <p>
                                                    {selectedCompany.totalResultados} {t("resultados")}
                                                    {" · "}
                                                    {selectedCompany.secciones?.length || 0} secciones
                                                </p>

                                                <div className="psyDashAccessMeta">
                                                    {loadingCompanyAccess ? (
                                                        <span className="psyDashAccessBadge psyDashAccessBadge--loading">
                                                            {t("Consultando acceso...")}
                                                        </span>
                                                    ) : selectedCompanyAccess?.exists ? (
                                                        <>
                                                            <span
                                                                className={
                                                                    selectedCompanyAccess.activo
                                                                        ? "psyDashAccessBadge psyDashAccessBadge--active"
                                                                        : "psyDashAccessBadge psyDashAccessBadge--inactive"
                                                                }
                                                            >
                                                                {selectedCompanyAccess.activo
                                                                    ? "ACCESO ACTIVO"
                                                                    : "ACCESO INACTIVO"}
                                                            </span>

                                                            {selectedCompanyAccess.ultimoEnvioAt && (
                                                                <small>
                                                                    {t("Último envío:")}{" "}
                                                                    {formatDate(
                                                                        selectedCompanyAccess.ultimoEnvioAt,
                                                                    )}
                                                                </small>
                                                            )}

                                                            <small>
                                                                Accesos:{" "}
                                                                {selectedCompanyAccess.accessCount || 0}
                                                            </small>
                                                        </>
                                                    ) : (
                                                        <span className="psyDashAccessBadge psyDashAccessBadge--none">
                                                            {t("SIN ACCESO GENERADO")}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="psyDashCompanyActions">
                                                <button
                                                    type="button"
                                                    className="psyDashBtn psyDashBtn--small"
                                                    onClick={() =>
                                                        handleCompanyFilter(
                                                            selectedCompany.id,
                                                        )
                                                    }
                                                >
                                                    {t("Ver resultados")}
                                                </button>

                                                {canManage && <button
                                                    type="button"
                                                    className="psyDashBtn psyDashBtn--outline psyDashBtn--small"
                                                    disabled={
                                                        selectedCompanyActionBusy
                                                    }
                                                    onClick={() =>
                                                        handleSendCompanyAccess(
                                                            selectedCompany.id,
                                                        )
                                                    }
                                                    title="Generar un nuevo enlace y enviarlo al correo registrado de la empresa."
                                                >
                                                    {companyAccessAction ===
                                                        `send:${selectedCompany.id}`
                                                        ? "Enviando..."
                                                        : selectedCompanyAccess?.exists
                                                            ? "Reenviar acceso"
                                                            : "Enviar acceso"}
                                                </button>}

                                                {canManage && <button
                                                    type="button"
                                                    className={
                                                        selectedCompanyAccess?.activo
                                                            ? "psyDashBtn psyDashBtn--dangerOutline psyDashBtn--small"
                                                            : "psyDashBtn psyDashBtn--successOutline psyDashBtn--small"
                                                    }
                                                    disabled={
                                                        selectedCompanyActionBusy ||
                                                        loadingCompanyAccess ||
                                                        !selectedCompanyAccess?.exists
                                                    }
                                                    onClick={() =>
                                                        handleToggleCompanyAccess(
                                                            selectedCompany.id,
                                                        )
                                                    }
                                                    title={
                                                        selectedCompanyAccess?.exists
                                                            ? selectedCompanyAccess.activo
                                                                ? "Desactivar inmediatamente el enlace de la empresa."
                                                                : "Reactivar el enlace empresarial."
                                                            : "Primero debes generar y enviar un acceso."
                                                    }
                                                >
                                                    {companyAccessAction ===
                                                        `deactivate:${selectedCompany.id}`
                                                        ? "Desactivando..."
                                                        : companyAccessAction ===
                                                            `activate:${selectedCompany.id}`
                                                            ? "Activando..."
                                                            : selectedCompanyAccess?.activo
                                                                ? "Desactivar acceso"
                                                                : "Activar acceso"}
                                                </button>}

                                                <button
                                                    type="button"
                                                    className="psyDashBtn psyDashBtn--outline psyDashBtn--small"
                                                    disabled={
                                                        generatingCompanyPdfId ===
                                                        selectedCompany.id
                                                    }
                                                    onClick={() =>
                                                        handleGenerateCompanyPdf(
                                                            selectedCompany.id,
                                                        )
                                                    }
                                                    title="Generar el informe empresarial completo en PDF."
                                                >
                                                    {generatingCompanyPdfId ===
                                                        selectedCompany.id
                                                        ? "Generando PDF..."
                                                        : "Generar informe"}
                                                </button>

                                                <button
                                                    type="button"
                                                    className="psyDashCompanyClose"
                                                    onClick={
                                                        handleCompanyClose
                                                    }
                                                >
                                                    {t("Cerrar")}
                                                </button>
                                            </div>
                                        </header>

                                        <section className="psyDashCompanyResults">
                                            <DistributionChart
                                                title={t("Género")}
                                                filterKey="genero"
                                                distribution={
                                                    selectedCompany
                                                        .analytics
                                                        ?.genero
                                                        ?.distribution
                                                }
                                                activeValue=""
                                                onSelect={() => { }}
                                                type="pie"
                                            />

                                            <DistributionChart
                                                title={t("Rango etario")}
                                                filterKey="rangoEtario"
                                                distribution={
                                                    selectedCompany
                                                        .analytics
                                                        ?.rangoEtario
                                                        ?.distribution
                                                }
                                                activeValue=""
                                                onSelect={() => { }}
                                            />

                                            <DistributionChart
                                                title={t("Comunicación")}
                                                filterKey="comunicacion"
                                                distribution={
                                                    selectedCompany
                                                        .analytics
                                                        ?.comunicacion
                                                        ?.distribution
                                                }
                                                activeValue=""
                                                onSelect={() => { }}
                                                type="pie"
                                            />

                                            <DistributionChart
                                                title={t("Productividad")}
                                                filterKey="productividad"
                                                distribution={
                                                    selectedCompany
                                                        .analytics
                                                        ?.productividad
                                                        ?.distribution
                                                }
                                                activeValue=""
                                                onSelect={() => { }}
                                            />
                                        </section>
                                    </article>
                                    </div>
                                )}

                                {(
                                    organizations
                                        ?.companies ||
                                    []
                                ).length ===
                                    0 ? (
                                    <div className="psyDashEmpty">
                                        {t("No existen resultados empresariales para los filtros actuales.")}
                                    </div>
                                ) : (
                                    (
                                        organizations
                                            ?.companies ||
                                        []
                                    ).map(
                                        (
                                            company,
                                        ) => (
                                            <article
                                                key={
                                                    company.id
                                                }
                                                className="psyDashCompany"
                                            >

                                                <header>

                                                    <div>
                                                        <span className="psyDashEyebrow">
                                                            {
                                                                company.sector ||
                                                                "Empresa"
                                                            }
                                                        </span>

                                                        <h3>
                                                            {
                                                                company.nombre
                                                            }
                                                        </h3>

                                                        <p>
                                                            {
                                                                company.totalResultados
                                                            }{" "}
                                                            {t("resultados")}
                                                            {" · "}
                                                            {
                                                                company
                                                                    .secciones
                                                                    ?.length ||
                                                                0
                                                            }{" "}
                                                            {t("secciones")}
                                                        </p>
                                                    </div>

                                                    <div className="psyDashCompanyActions">
                                                        <button
                                                            type="button"
                                                            className="psyDashBtn psyDashBtn--small"
                                                            onClick={() =>
                                                                handleCompanyOpen(
                                                                    company.id,
                                                                )
                                                            }
                                                            title="Ver información y resultados de la empresa"
                                                            aria-label={`Ver empresa ${company.nombre}`}
                                                        >
                                                            <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16M3 21h18M9 7h2M9 11h2M9 15h2M17 9h2a2 2 0 0 1 2 2v10"/></svg>
                                                        </button>

                                                        {canManage && <button
                                                            type="button"
                                                            className="psyDashCompanyIconBtn"
                                                            disabled={
                                                                Boolean(
                                                                    companyAccessAction?.endsWith(
                                                                        `:${company.id}`,
                                                                    ),
                                                                )
                                                            }
                                                            onClick={() =>
                                                                handleSendCompanyAccess(
                                                                    company.id,
                                                                )
                                                            }
                                                            title="Generar un nuevo enlace y enviarlo al correo de la empresa."
                                                            aria-label="Enviar acceso por correo"
                                                        >
                                                            <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m3 6 9 7 9-7"/></svg>
                                                        </button>}


                                                        <button
                                                            type="button"
                                                            className="psyDashCompanyIconBtn"
                                                            disabled={
                                                                generatingCompanyPdfId ===
                                                                company.id
                                                            }
                                                            onClick={() =>
                                                                handleGenerateCompanyPdf(
                                                                    company.id,
                                                                )
                                                            }
                                                            title="Generar el mismo informe empresarial completo en PDF."
                                                            aria-label={t("Generar informe empresarial")}
                                                        >
                                                            {generatingCompanyPdfId ===
                                                                company.id
                                                                ? "..."
                                                                : <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 2h9l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z"/><path d="M14 2v6h6M8 13h8M8 17h6"/></svg>}
                                                        </button>
                                                    </div>

                                                </header>

                                                <div className="psyDashCompany__stats">

                                                    <div>
                                                        <span>
                                                            {t("Comunicación dominante")}
                                                        </span>

                                                        <strong>
                                                            {
                                                                company
                                                                    .analytics
                                                                    ?.comunicacion
                                                                    ?.distribution
                                                                    ?.[0]
                                                                    ?.key ||
                                                                "—"
                                                            }
                                                        </strong>
                                                    </div>

                                                    <div>
                                                        <span>
                                                            {t("Cerebro dominante")}
                                                        </span>

                                                        <strong>
                                                            {
                                                                company
                                                                    .analytics
                                                                    ?.cerebro
                                                                    ?.distribution
                                                                    ?.[0]
                                                                    ?.key ||
                                                                "—"
                                                            }
                                                        </strong>
                                                    </div>

                                                    <div>
                                                        <span>
                                                            {t("VAK dominante")}
                                                        </span>

                                                        <strong>
                                                            {
                                                                company
                                                                    .analytics
                                                                    ?.vak
                                                                    ?.distribution
                                                                    ?.[0]
                                                                    ?.key ||
                                                                "—"
                                                            }
                                                        </strong>
                                                    </div>

                                                    <div>
                                                        <span>
                                                            {t("Productividad promedio")}
                                                        </span>

                                                        <strong>
                                                            {
                                                                company
                                                                    .analytics
                                                                    ?.productividad
                                                                    ?.promedioPorcentaje ??
                                                                0
                                                            }
                                                            %
                                                        </strong>
                                                    </div>

                                                </div>

                                                <div className="psyDashSectionGrid">

                                                    {(
                                                        company.secciones ||
                                                        []
                                                    ).map(
                                                        (
                                                            section,
                                                        ) => (
                                                            <button
                                                                key={
                                                                    section.id
                                                                }
                                                                type="button"
                                                                className="psyDashSectionCard"
                                                                onClick={() =>
                                                                    handleSectionFilter(
                                                                        company.id,
                                                                        section.id,
                                                                    )
                                                                }
                                                            >
                                                                <span>
                                                                    {
                                                                        section.nombre
                                                                    }
                                                                </span>

                                                                <strong>
                                                                    {
                                                                        section.totalResultados
                                                                    }
                                                                </strong>

                                                                <small>
                                                                    {t("resultados")}
                                                                </small>
                                                            </button>
                                                        ),
                                                    )}

                                                </div>

                                            </article>
                                        ),
                                    )
                                )}

                            </section>
                        )}

                    {/* =================================================
              PARTICIPANTES
          ================================================= */}

                    {view ===
                        "personas" && (
                            <section className="psyDashParticipants">

                                <div className="psyDashParticipants__toolbar">

                                    <div>
                                        <span className="psyDashEyebrow">
                                            {t("Detalle individual")}
                                        </span>

                                        <h3>
                                            {t("Participantes")}
                                        </h3>
                                    </div>

                                    <div className="psyDashParticipantControls">

                                        <input
                                            type="search"
                                            placeholder={t("Buscar nombre, cédula, correo...")}
                                            value={
                                                participantSearch
                                            }
                                            onChange={(
                                                event,
                                            ) => {
                                                setParticipantPage(
                                                    1,
                                                );

                                                setParticipantSearch(
                                                    event
                                                        .target
                                                        .value,
                                                );
                                            }}
                                        />

                                        <select
                                            value={
                                                participantLimit
                                            }
                                            onChange={(
                                                event,
                                            ) => {
                                                setParticipantPage(
                                                    1,
                                                );

                                                setParticipantLimit(
                                                    Number(
                                                        event
                                                            .target
                                                            .value,
                                                    ),
                                                );
                                            }}
                                        >
                                            <option value={10}>
                                                10 filas
                                            </option>

                                            <option value={20}>
                                                20 filas
                                            </option>

                                            <option value={50}>
                                                50 filas
                                            </option>

                                            <option value={100}>
                                                100 filas
                                            </option>
                                        </select>

                                    </div>
                                </div>


                                {canDelete && psyDelete && <div className="psyDashDeleteOverlay" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget && !psyDeleteBusy) setPsyDelete(null); }}>
                                    <div className="psyDashDeleteDialog" role="dialog" aria-modal="true" aria-labelledby="psyDashDeleteTitle" aria-describedby="psyDashDeleteDescription">
                                        <div className="psyDashDeleteHeader">
                                            <span className="psyDashDeleteWarningIcon" aria-hidden="true"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3 2.5 20h19L12 3Z"/><path d="M12 9v5M12 17h.01"/></svg></span>
                                            <div><span className="psyDashDeleteEyebrow">{t("Acción irreversible")}</span><h3 id="psyDashDeleteTitle">{t("Eliminar evaluación")}</h3></div>
                                            <button type="button" className="psyDashDeleteClose" title={t("Cerrar")} aria-label={t("Cerrar ventana")} disabled={psyDeleteBusy} onClick={() => setPsyDelete(null)}>×</button>
                                        </div>
                                        <div className="psyDashDeleteBody">
                                            <p id="psyDashDeleteDescription">{t("Estás a punto de eliminar la evaluación y sus respuestas.")} <strong>{t("Esta acción no se puede deshacer.")}</strong></p>
                                            <div className="psyDashDeleteParticipant"><span>{t("Participante")}</span><strong>{psyDelete.participante?.nombreCompleto || "Este participante"}</strong><small>{psyDelete.participante?.email || ""}</small></div>
                                            <div className="psyDashDeleteSecurity"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg><span>Para proteger los registros, enviaremos un código al correo del superadministrador autenticado.</span></div>
                                            <button type="button" className="psyDashDeleteSendCode" onClick={psySendDeleteCode} disabled={psyDeleteBusy}>{psyDeleteBusy ? "Procesando…" : psyDeleteExpires ? "Enviar nuevo código" : "Enviar código de verificación"}</button>
                                            {psyDeleteExpires && <div className="psyDashDeleteVerify"><label htmlFor="psyDashDeleteCode">{t("Código de verificación (6 dígitos)")}</label><input id="psyDashDeleteCode" inputMode="numeric" pattern="[0-9]*" maxLength={6} autoComplete="one-time-code" value={psyDeleteCode} onChange={e => setPsyDeleteCode(e.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="••••••"/><small>El código caduca 5 minutos después de su emisión. Si ha caducado, solicita uno nuevo.</small></div>}
                                            {psyDeleteStatus && <p className="psyDashDeleteFeedback" role="status">{psyDeleteStatus}</p>}
                                        </div>
                                        <div className="psyDashDeleteActions"><button type="button" className="psyDashDeleteCancel" disabled={psyDeleteBusy} onClick={() => setPsyDelete(null)}>{t("Cancelar")}</button><button type="button" className="psyDashDeleteConfirm" disabled={psyDeleteBusy || !psyDeleteExpires || psyDeleteCode.length !== 6 || Date.now() >= psyDeleteExpires} onClick={psyConfirmDelete}>{psyDeleteBusy ? "Procesando…" : "Eliminar definitivamente"}</button></div>
                                    </div>
                                </div>}
                                <div className="psyDashTableWrap">

                                    <div className="psyDashColumnTools"><span>Arrastra los encabezados para mover columnas. Pulsa para ordenar.</span><button type="button" onClick={() => {setPsyColumnOrder([...PSY_DEFAULT_ORDER]);setPsySort({id:"fecha",direction:"desc"});}}>{t("Restablecer columnas")}</button></div>
                                    <table className="psyDashTable">
                                        <thead><tr>{psyColumnOrder.map(id => {
                                            const column = PSY_COLUMNS.find(c=>c.id===id);
                                            return <th key={id} draggable onDragStart={e => {setPsyDragging(id);e.dataTransfer.effectAllowed="move";e.dataTransfer.setData("text/plain",id);}} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();psyMoveColumn(e.dataTransfer.getData("text/plain") || psyDragging,id);setPsyDragging(null);}} onDragEnd={()=>setPsyDragging(null)} className="psyDashMovableHeader">
                                                <button type="button" onClick={()=>setPsySort(prev=>({id,direction:prev.id===id && prev.direction==="asc"?"desc":"asc"}))} title={`Ordenar por ${t(column.label)}`}>
                                                    <span>{t(column.label)}</span><span aria-hidden="true">{psySort.id===id ? (psySort.direction==="asc" ? " ↑" : " ↓") : " ↕"}</span>
                                                </button>
                                            </th>;
                                        })}</tr></thead>
                                        <tbody>
                                            {psyRows.map(row=><tr key={row.evaluationId}>{psyColumnOrder.map(id=><td key={id}>{psyCell(row,id)}</td>)}</tr>)}
                                            {psyRows.length===0 && <tr><td colSpan={psyColumnOrder.length}><div className="psyDashEmpty">{t("No existen participantes para los filtros actuales.")}</div></td></tr>}
                                        </tbody>
                                    </table>

                                </div>

                                {/* =============================================
                  PAGINACIÓN
              ============================================= */}

                                <footer className="psyDashPagination">

                                    <span>
                                        {
                                            participants
                                                ?.pagination
                                                ?.total ??
                                            0
                                        }{" "}
                                        {t("resultados")}
                                        {" · "}
                                        {t("página")}{" "}
                                        {
                                            participants
                                                ?.pagination
                                                ?.page ??
                                            1
                                        }{" "}
                                        de{" "}
                                        {
                                            participants
                                                ?.pagination
                                                ?.totalPages ??
                                            1
                                        }
                                    </span>

                                    <div>

                                        <button
                                            type="button"
                                            disabled={
                                                !participants
                                                    ?.pagination
                                                    ?.hasPrevious
                                            }
                                            onClick={() =>
                                                setParticipantPage(
                                                    (
                                                        page,
                                                    ) =>
                                                        Math.max(
                                                            1,
                                                            page -
                                                            1,
                                                        ),
                                                )
                                            }
                                        >
                                            {t("Anterior")}
                                        </button>

                                        <button
                                            type="button"
                                            disabled={
                                                !participants
                                                    ?.pagination
                                                    ?.hasNext
                                            }
                                            onClick={() =>
                                                setParticipantPage(
                                                    (
                                                        page,
                                                    ) =>
                                                        page +
                                                        1,
                                                )
                                            }
                                        >
                                            {t("Siguiente")}
                                        </button>

                                    </div>
                                </footer>

                            </section>
                        )}

                </>
            )}

            {/* ===================================================
          MODAL - VINCULAR EMPRESA / SECCIÓN
      =================================================== */}

            {canManage && organizationLinkModal.open && (
                <div
                    className="psyDashOrgLinkBackdrop"
                    onMouseDown={(
                        event,
                    ) => {
                        if (
                            event.target ===
                            event.currentTarget
                        ) {
                            closeOrganizationLinkModal();
                        }
                    }}
                >
                    <section
                        className="psyDashOrgLinkModal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="psyDashOrgLinkTitle"
                    >
                        <button
                            type="button"
                            className="psyDashOrgLinkModal__close"
                            onClick={
                                closeOrganizationLinkModal
                            }
                            disabled={
                                linkingParticipantOrganization
                            }
                            aria-label={t("Cerrar")}
                        >
                            ×
                        </button>

                        <div className="psyDashOrgLinkModal__icon">
                            ↗
                        </div>

                        <div className="psyDashOrgLinkModal__content">
                            <span className="psyDashEyebrow">
                                {t("Vinculación organizacional")}
                            </span>

                            <h2 id="psyDashOrgLinkTitle">
                                {t("Vincular empresa y sección")}
                            </h2>

                            <p>
                                Esta asignación quedará guardada
                                en esta evaluación y también
                                actualizará la empresa y sección
                                actuales del usuario.
                            </p>

                            <div className="psyDashOrgLinkParticipant">
                                <span>
                                    {t("Participante")}
                                </span>

                                <strong>
                                    {
                                        organizationLinkModal
                                            .participantName
                                    }
                                </strong>
                            </div>

                            <div className="psyDashOrgLinkFields">
                                <label>
                                    <span>
                                        {t("Empresa")}
                                    </span>

                                    <select
                                        value={
                                            organizationLinkModal
                                                .empresaId
                                        }
                                        onChange={(
                                            event,
                                        ) =>
                                            setOrganizationLinkModal(
                                                (
                                                    prev,
                                                ) => ({
                                                    ...prev,
                                                    empresaId:
                                                        event
                                                            .target
                                                            .value,
                                                    seccionId:
                                                        "",
                                                    error:
                                                        "",
                                                }),
                                            )
                                        }
                                        disabled={
                                            linkingParticipantOrganization
                                        }
                                    >
                                        <option value="">
                                            {t("Selecciona una empresa")}
                                        </option>

                                        {companyFilterOptions.map(
                                            (
                                                company,
                                            ) => (
                                                <option
                                                    key={
                                                        company.id
                                                    }
                                                    value={
                                                        company.id
                                                    }
                                                >
                                                    {
                                                        company.nombre
                                                    }
                                                </option>
                                            ),
                                        )}
                                    </select>
                                </label>

                                <label>
                                    <span>
                                        {t("Sección")}
                                    </span>

                                    <select
                                        value={
                                            organizationLinkModal
                                                .seccionId
                                        }
                                        onChange={(
                                            event,
                                        ) =>
                                            setOrganizationLinkModal(
                                                (
                                                    prev,
                                                ) => ({
                                                    ...prev,
                                                    seccionId:
                                                        event
                                                            .target
                                                            .value,
                                                    error:
                                                        "",
                                                }),
                                            )
                                        }
                                        disabled={
                                            !organizationLinkModal
                                                .empresaId ||
                                            linkingParticipantOrganization
                                        }
                                    >
                                        <option value="">
                                            {organizationLinkModal
                                                .empresaId
                                                ? "Selecciona una sección"
                                                : "Primero selecciona una empresa"}
                                        </option>

                                        {organizationLinkSections.map(
                                            (
                                                section,
                                            ) => (
                                                <option
                                                    key={
                                                        section.id
                                                    }
                                                    value={
                                                        section.id
                                                    }
                                                >
                                                    {
                                                        section.nombre
                                                    }
                                                </option>
                                            ),
                                        )}
                                    </select>
                                </label>
                            </div>

                            {organizationLinkModal.error && (
                                <div className="psyDashOrgLinkError">
                                    {
                                        organizationLinkModal
                                            .error
                                    }
                                </div>
                            )}

                            <div className="psyDashOrgLinkNotice">
                                <strong>
                                    Importante:
                                </strong>{" "}
                                si después el usuario cambia de
                                empresa en su perfil, esta
                                evaluación conservará la
                                vinculación que guardes aquí.
                            </div>
                        </div>

                        <footer className="psyDashOrgLinkModal__actions">
                            <button
                                type="button"
                                className="psyDashBtn psyDashBtn--outline"
                                onClick={
                                    closeOrganizationLinkModal
                                }
                                disabled={
                                    linkingParticipantOrganization
                                }
                            >
                                {t("Cancelar")}
                            </button>

                            <button
                                type="button"
                                className="psyDashBtn psyDashOrgLinkSave"
                                onClick={
                                    saveOrganizationLink
                                }
                                disabled={
                                    linkingParticipantOrganization
                                }
                            >
                                {linkingParticipantOrganization
                                    ? "Guardando..."
                                    : "Guardar vinculación"}
                            </button>
                        </footer>
                    </section>
                </div>
            )}

            {/* ===================================================
          MODAL PROFESIONAL - ACCESO EMPRESARIAL
      =================================================== */}

            {canManage && accessModal.open && (
                <div
                    className="psyDashAccessModalBackdrop"
                    onMouseDown={(
                        event,
                    ) => {
                        if (
                            event.target ===
                            event.currentTarget
                        ) {
                            closeAccessModal();
                        }
                    }}
                >
                    <section
                        className={`psyDashAccessModal psyDashAccessModal--${accessModal.type}`}
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="psyDashAccessModalTitle"
                    >
                        <button
                            type="button"
                            className="psyDashAccessModal__close"
                            onClick={
                                closeAccessModal
                            }
                            disabled={
                                Boolean(
                                    accessModal.companyId &&
                                    companyAccessAction?.endsWith(
                                        `:${accessModal.companyId}`,
                                    ),
                                )
                            }
                            aria-label={t("Cerrar")}
                        >
                            ×
                        </button>

                        <div className="psyDashAccessModal__icon">
                            {accessModal.type ===
                            "deactivate"
                                ? "!"
                                : accessModal.type ===
                                  "activate"
                                ? "✓"
                                : accessModal.type ===
                                  "send"
                                ? "✉"
                                : "i"}
                        </div>

                        <div className="psyDashAccessModal__content">
                            <span className="psyDashEyebrow">
                                {t("Acceso empresarial")}
                            </span>

                            <h2
                                id="psyDashAccessModalTitle"
                            >
                                {
                                    accessModal.title
                                }
                            </h2>

                            <p>
                                {
                                    accessModal.message
                                }
                            </p>

                            {accessModal.companyName && (
                                <div className="psyDashAccessModal__company">
                                    <span>
                                        {t("Empresa")}
                                    </span>

                                    <strong>
                                        {
                                            accessModal.companyName
                                        }
                                    </strong>
                                </div>
                            )}
                        </div>

                        <footer className="psyDashAccessModal__actions">
                            {accessModal.type ===
                            "info" ? (
                                <button
                                    type="button"
                                    className="psyDashBtn"
                                    onClick={
                                        closeAccessModal
                                    }
                                >
                                    Entendido
                                </button>
                            ) : accessModal.type ===
                              "send" ? (
                                <>
                                    <button
                                        type="button"
                                        className="psyDashBtn psyDashBtn--outline"
                                        onClick={
                                            closeAccessModal
                                        }
                                        disabled={
                                            Boolean(
                                                accessModal.companyId &&
                                                companyAccessAction?.endsWith(
                                                    `:${accessModal.companyId}`,
                                                ),
                                            )
                                        }
                                    >
                                        {t("Cancelar")}
                                    </button>

                                    <button
                                        type="button"
                                        className="psyDashBtn psyDashAccessModal__confirm psyDashAccessModal__confirm--send"
                                        onClick={
                                            confirmSendCompanyAccess
                                        }
                                        disabled={
                                            Boolean(
                                                accessModal.companyId &&
                                                companyAccessAction?.endsWith(
                                                    `:${accessModal.companyId}`,
                                                ),
                                            )
                                        }
                                    >
                                        {accessModal.companyId &&
                                        companyAccessAction ===
                                            `send:${accessModal.companyId}`
                                            ? "Enviando..."
                                            : "Sí, generar y enviar"}
                                    </button>
                                </>
                            ) : (
                                <>
                                    <button
                                        type="button"
                                        className="psyDashBtn psyDashBtn--outline"
                                        onClick={
                                            closeAccessModal
                                        }
                                        disabled={
                                            Boolean(
                                                accessModal.companyId &&
                                                companyAccessAction?.endsWith(
                                                    `:${accessModal.companyId}`,
                                                ),
                                            )
                                        }
                                    >
                                        {t("Cancelar")}
                                    </button>

                                    <button
                                        type="button"
                                        className={
                                            accessModal.nextActive
                                                ? "psyDashBtn psyDashAccessModal__confirm psyDashAccessModal__confirm--activate"
                                                : "psyDashBtn psyDashAccessModal__confirm psyDashAccessModal__confirm--deactivate"
                                        }
                                        onClick={
                                            confirmToggleCompanyAccess
                                        }
                                        disabled={
                                            Boolean(
                                                accessModal.companyId &&
                                                companyAccessAction?.endsWith(
                                                    `:${accessModal.companyId}`,
                                                ),
                                            )
                                        }
                                    >
                                        {accessModal.companyId &&
                                        companyAccessAction ===
                                            `activate:${accessModal.companyId}`
                                            ? "Activando..."
                                            : accessModal.companyId &&
                                              companyAccessAction ===
                                                  `deactivate:${accessModal.companyId}`
                                            ? "Desactivando..."
                                            : accessModal.nextActive
                                            ? "Sí, activar acceso"
                                            : "Sí, desactivar acceso"}
                                    </button>
                                </>
                            )}
                        </footer>
                    </section>
                </div>
            )}

            {/* ===================================================
          MODAL DETALLE
      =================================================== */}

            {(loadingDetail ||
                participantDetail) && (
                    <div
                        className="psyDashModalBackdrop"
                        onMouseDown={(
                            event,
                        ) => {
                            if (
                                event.target ===
                                event.currentTarget
                            ) {
                                closeParticipantDetail();
                            }
                        }}
                    >

                        <section className="psyDashModal">

                            <header className="psyDashModal__header">

                                <div>
                                    <span className="psyDashEyebrow">
                                        {t("Resultado individual")}
                                    </span>

                                    <h2>
                                        {participantDetail
                                            ?.participant
                                            ?.user
                                            ? `${participantDetail
                                                .participant
                                                .user
                                                .firstName ||
                                                ""
                                                } ${participantDetail
                                                    .participant
                                                    .user
                                                    .lastName ||
                                                ""
                                                }`.trim()
                                            : "Detalle psicométrico"}
                                    </h2>
                                </div>

                                <button
                                    type="button"
                                    className="psyDashModalClose"
                                    onClick={
                                        closeParticipantDetail
                                    }
                                    aria-label={t("Cerrar")}
                                >
                                    ×
                                </button>

                            </header>

                            {loadingDetail ? (
                                <div className="psyDashLoading">

                                    <div className="psyDashSpinner" />

                                    <p>
                                        {t("Cargando detalle...")}
                                    </p>

                                </div>
                            ) : (
                                <div className="psyDashModal__body">

                                    {/* =========================================
                    RESUMEN PARTICIPANTE
                ========================================= */}

                                    <div className="psyDashDetailSummary">

                                        <div>
                                            <span>
                                                Tipo
                                            </span>

                                            <strong>
                                                {participantDetail
                                                    ?.participant
                                                    ?.tipoParticipante ===
                                                    "empresa"
                                                    ? "Empresa"
                                                    : "Individual"}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>
                                                {t("Empresa")}
                                            </span>

                                            <strong>
                                                {participantDetail
                                                    ?.participant
                                                    ?.empresa
                                                    ?.nombreComercial ||
                                                    participantDetail
                                                        ?.participant
                                                        ?.empresa
                                                        ?.razonSocial ||
                                                    "Individual"}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>
                                                {t("Sección")}
                                            </span>

                                            <strong>
                                                {participantDetail
                                                    ?.participant
                                                    ?.seccion
                                                    ?.nombre ||
                                                    "—"}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>
                                                {t("Género")}
                                            </span>

                                            <strong>
                                                {participantDetail
                                                    ?.participant
                                                    ?.demografia
                                                    ?.genero ||
                                                    participantDetail
                                                        ?.participant
                                                        ?.user
                                                        ?.genre ||
                                                    "—"}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>
                                                {t("Rango etario")}
                                            </span>

                                            <strong>
                                                {participantDetail
                                                    ?.participant
                                                    ?.demografia
                                                    ?.rangoEtarioLabel ||
                                                    getDisplayValue(
                                                        "rangoEtario",
                                                        participantDetail
                                                            ?.participant
                                                            ?.demografia
                                                            ?.rangoEtario,
                                                    ) ||
                                                    "—"}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>
                                                {t("Finalización")}
                                            </span>

                                            <strong>
                                                {formatDate(
                                                    participantDetail
                                                        ?.evaluation
                                                        ?.fechaFinalizacion,
                                                )}
                                            </strong>
                                        </div>

                                    </div>

                                    {/* =========================================
                    RESULTADOS PRINCIPALES
                ========================================= */}

                                    <div className="psyDashResultCards">

                                        <article>
                                            <span>
                                                {t("Animodo")}
                                            </span>

                                            <strong>
                                                {participantDetail
                                                    ?.result
                                                    ?.animodoCategoria ||
                                                    participantDetail
                                                        ?.result
                                                        ?.animodo
                                                        ?.personalityAnimal ||
                                                    participantDetail
                                                        ?.result
                                                        ?.animodo
                                                        ?.animal ||
                                                    "—"}
                                            </strong>

                                            {participantDetail
                                                ?.result
                                                ?.animodo
                                                ?.animal && (
                                                    <small>
                                                        {
                                                            participantDetail
                                                                .result
                                                                .animodo
                                                                .animal
                                                        }
                                                    </small>
                                                )}
                                        </article>

                                        <article
                                            style={{
                                                background:
                                                    getDimensionColor(
                                                        "comunicacion",
                                                        participantDetail
                                                            ?.result
                                                            ?.communication
                                                            ?.dominantColor,
                                                        0,
                                                    ),
                                            }}
                                        >
                                            <span>
                                                {t("Comunicación")}
                                            </span>

                                            <strong>
                                                {participantDetail
                                                    ?.result
                                                    ?.communication
                                                    ?.dominantColor ||
                                                    "—"}
                                            </strong>

                                            <small>
                                                {participantDetail
                                                    ?.result
                                                    ?.communication
                                                    ?.communicationType ||
                                                    ""}
                                            </small>
                                        </article>

                                        <article
                                            style={{
                                                background:
                                                    getDimensionColor(
                                                        "cerebro",
                                                        participantDetail
                                                            ?.result
                                                            ?.brain
                                                            ?.brainCategory,
                                                        0,
                                                    ),
                                            }}
                                        >
                                            <span>
                                                Cerebro
                                            </span>

                                            <strong>
                                                {participantDetail
                                                    ?.result
                                                    ?.brain
                                                    ?.brainCategory ||
                                                    "—"}
                                            </strong>

                                            <small>
                                                {participantDetail
                                                    ?.result
                                                    ?.brain
                                                    ?.brainType ||
                                                    ""}
                                            </small>
                                        </article>

                                        <article
                                            style={{
                                                background:
                                                    getDimensionColor(
                                                        "negociacion",
                                                        participantDetail
                                                            ?.result
                                                            ?.negotiation
                                                            ?.classification,
                                                        0,
                                                    ),
                                            }}
                                        >
                                            <span>
                                                {t("Negociación")}
                                            </span>

                                            <strong>
                                                {participantDetail
                                                    ?.result
                                                    ?.negotiation
                                                    ?.classification ||
                                                    "—"}
                                            </strong>

                                            <small>
                                                {participantDetail
                                                    ?.result
                                                    ?.negotiation
                                                    ?.totalScore ??
                                                    0}{" "}
                                                puntos
                                            </small>
                                        </article>

                                        <article
                                            style={{
                                                background:
                                                    getDimensionColor(
                                                        "vak",
                                                        participantDetail
                                                            ?.result
                                                            ?.vak
                                                            ?.dominantStyle,
                                                        0,
                                                    ),
                                            }}
                                        >
                                            <span>
                                                VAK
                                            </span>

                                            <strong>
                                                {participantDetail
                                                    ?.result
                                                    ?.vak
                                                    ?.dominantStyle ||
                                                    "—"}
                                            </strong>

                                            {participantDetail
                                                ?.result
                                                ?.vak
                                                ?.tied && (
                                                    <small>
                                                        Empate:{" "}
                                                        {(
                                                            participantDetail
                                                                ?.result
                                                                ?.vak
                                                                ?.tiedCategories ||
                                                            []
                                                        ).join(
                                                            " / ",
                                                        )}
                                                    </small>
                                                )}
                                        </article>

                                        <article
                                            style={{
                                                background:
                                                    getDimensionColor(
                                                        "persistencia",
                                                        participantDetail
                                                            ?.result
                                                            ?.persistence
                                                            ?.level,
                                                        0,
                                                    ),
                                            }}
                                        >
                                            <span>
                                                {t("Persistencia")}
                                            </span>

                                            <strong>
                                                {participantDetail
                                                    ?.result
                                                    ?.persistence
                                                    ?.level ||
                                                    "—"}
                                            </strong>

                                            <small>
                                                {participantDetail
                                                    ?.result
                                                    ?.persistence
                                                    ?.score ??
                                                    0}
                                                /4
                                            </small>
                                        </article>

                                        <article
                                            style={{
                                                background:
                                                    getDimensionColor(
                                                        "productividad",
                                                        participantDetail
                                                            ?.result
                                                            ?.productivityIndex
                                                            ?.classification,
                                                        0,
                                                    ),
                                            }}
                                        >
                                            <span>
                                                {t("Productividad")}
                                            </span>

                                            <strong>
                                                {participantDetail
                                                    ?.result
                                                    ?.productivityIndex
                                                    ?.classification ||
                                                    "—"}
                                            </strong>

                                            <small>
                                                {participantDetail
                                                    ?.result
                                                    ?.productivityIndex
                                                    ?.percentage ??
                                                    0}
                                                %
                                            </small>
                                        </article>

                                        <article>
                                            <span>
                                                {t("Personalidad")}
                                            </span>

                                            <strong>
                                                {participantDetail
                                                    ?.result
                                                    ?.personality
                                                    ?.nombre ||
                                                    participantDetail
                                                        ?.result
                                                        ?.personality
                                                        ?.codigo ||
                                                    "—"}
                                            </strong>
                                        </article>

                                    </div>

                                    {/* =========================================
                    INFORMACIÓN NUMÉRICA
                ========================================= */}

                                    <div className="psyDashNumericGrid">

                                        <article>
                                            <h4>
                                                {t("Comunicación")}
                                            </h4>

                                            {Object.entries(
                                                participantDetail
                                                    ?.result
                                                    ?.communication
                                                    ?.percentages ||
                                                {},
                                            ).map(
                                                ([
                                                    key,
                                                    value,
                                                ]) => (
                                                    <div
                                                        key={
                                                            key
                                                        }
                                                    >
                                                        <span
                                                            style={{
                                                                color:
                                                                    getDimensionColor(
                                                                        "comunicacion",
                                                                        key,
                                                                        0,
                                                                    ),
                                                                fontWeight:
                                                                    800,
                                                            }}
                                                        >
                                                            {key}
                                                        </span>

                                                        <strong>
                                                            {
                                                                value
                                                            }
                                                            %
                                                        </strong>
                                                    </div>
                                                ),
                                            )}
                                        </article>

                                        <article>
                                            <h4>
                                                Cerebro
                                            </h4>

                                            {Object.entries(
                                                participantDetail
                                                    ?.result
                                                    ?.brain
                                                    ?.percentages ||
                                                {},
                                            ).map(
                                                ([
                                                    key,
                                                    value,
                                                ]) => (
                                                    <div
                                                        key={
                                                            key
                                                        }
                                                    >
                                                        <span
                                                            style={{
                                                                color:
                                                                    getDimensionColor(
                                                                        "cerebro",
                                                                        key,
                                                                        0,
                                                                    ),
                                                                fontWeight:
                                                                    800,
                                                            }}
                                                        >
                                                            {key}
                                                        </span>

                                                        <strong>
                                                            {
                                                                value
                                                            }
                                                            %
                                                        </strong>
                                                    </div>
                                                ),
                                            )}
                                        </article>

                                        <article>
                                            <h4>
                                                VAK
                                            </h4>

                                            {Object.entries(
                                                participantDetail
                                                    ?.result
                                                    ?.vak
                                                    ?.percentages ||
                                                {},
                                            ).map(
                                                ([
                                                    key,
                                                    value,
                                                ]) => (
                                                    <div
                                                        key={
                                                            key
                                                        }
                                                    >
                                                        <span
                                                            style={{
                                                                color:
                                                                    getDimensionColor(
                                                                        "vak",
                                                                        key,
                                                                        0,
                                                                    ),
                                                                fontWeight:
                                                                    800,
                                                            }}
                                                        >
                                                            {key}
                                                        </span>

                                                        <strong>
                                                            {
                                                                value
                                                            }
                                                            %
                                                        </strong>
                                                    </div>
                                                ),
                                            )}
                                        </article>

                                        <article>
                                            <h4>
                                                {t("Productividad")}
                                            </h4>

                                            <div>
                                                <span>
                                                    Puntaje
                                                </span>

                                                <strong>
                                                    {participantDetail
                                                        ?.result
                                                        ?.productivityIndex
                                                        ?.score ??
                                                        "—"}
                                                    /
                                                    {participantDetail
                                                        ?.result
                                                        ?.productivityIndex
                                                        ?.maxScore ??
                                                        6}
                                                </strong>
                                            </div>

                                            <div>
                                                <span>
                                                    Porcentaje
                                                </span>

                                                <strong>
                                                    {participantDetail
                                                        ?.result
                                                        ?.productivityIndex
                                                        ?.percentage ??
                                                        0}
                                                    %
                                                </strong>
                                            </div>

                                            <div>
                                                <span>
                                                    {t("Clasificación")}
                                                </span>

                                                <strong>
                                                    {participantDetail
                                                        ?.result
                                                        ?.productivityIndex
                                                        ?.classification ||
                                                        "—"}
                                                </strong>
                                            </div>
                                        </article>

                                    </div>

                                    {/* =========================================
                    PERSONALIDAD
                ========================================= */}

                                    {participantDetail
                                        ?.result
                                        ?.personality && (
                                            <article className="psyDashPersonalityDetail">

                                                <div>
                                                    <span className="psyDashEyebrow">
                                                        {t("Personalidad")}
                                                    </span>

                                                    <h3>
                                                        {
                                                            participantDetail
                                                                .result
                                                                .personality
                                                                .nombre
                                                        }
                                                    </h3>

                                                    <p>
                                                        Código:{" "}
                                                        <strong>
                                                            {
                                                                participantDetail
                                                                    .result
                                                                    .personality
                                                                    .codigo
                                                            }
                                                        </strong>
                                                    </p>
                                                </div>

                                                <div className="psyDashPersonalityColors">

                                                    <span
                                                        style={{
                                                            background:
                                                                getDimensionColor(
                                                                    "cerebro",
                                                                    participantDetail
                                                                        .result
                                                                        .brain
                                                                        ?.brainCategory,
                                                                    0,
                                                                ),
                                                        }}
                                                    >
                                                        Cabeza:{" "}
                                                        {
                                                            participantDetail
                                                                .result
                                                                .personality
                                                                .colorCabeza
                                                        }
                                                    </span>

                                                    <span
                                                        style={{
                                                            background:
                                                                getDimensionColor(
                                                                    "comunicacion",
                                                                    participantDetail
                                                                        .result
                                                                        .personality
                                                                        .colorPecho,
                                                                    0,
                                                                ),
                                                        }}
                                                    >
                                                        Pecho:{" "}
                                                        {
                                                            participantDetail
                                                                .result
                                                                .personality
                                                                .colorPecho
                                                        }
                                                    </span>

                                                </div>

                                            </article>
                                        )}

                                </div>
                            )}

                        </section>

                    </div>
                )}

        </section>
    );
};

export default PsychometricDashboard;