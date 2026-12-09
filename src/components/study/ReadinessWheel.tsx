"use client";

import { useState, useMemo, useId } from "react";
import { motion } from "motion/react";
import { ChevronLeft, ChevronRight, ArrowUpRight } from "lucide-react";

export interface ReadinessWheelTopic {
  id: string;
  order: number;
  title: string;
  readinessPercent: number;
}

export interface ReadinessWheelProps {
  overallReadiness: number;
  topics: ReadinessWheelTopic[];
  onJumpToTopic: (topicId: string) => void;
}

const CX = 200;
const CY = 200;
const INNER_R = 82;
const OUTER_R = 148;
const TEXT_ARC_R = 166;
const GAP_DEG = 3.2;

function polarToCartesian(cx: number, cy: number, radius: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(rad),
    y: cy + radius * Math.sin(rad),
  };
}

function describeAnnularWedge(
  cx: number,
  cy: number,
  innerR: number,
  outerR: number,
  startDeg: number,
  endDeg: number
): string {
  const startOuter = polarToCartesian(cx, cy, outerR, startDeg);
  const endOuter = polarToCartesian(cx, cy, outerR, endDeg);
  const endInner = polarToCartesian(cx, cy, innerR, endDeg);
  const startInner = polarToCartesian(cx, cy, innerR, startDeg);
  const largeArc = endDeg - startDeg > 180 ? 1 : 0;

  return [
    `M ${startOuter.x.toFixed(2)} ${startOuter.y.toFixed(2)}`,
    `A ${outerR} ${outerR} 0 ${largeArc} 1 ${endOuter.x.toFixed(2)} ${endOuter.y.toFixed(2)}`,
    `L ${endInner.x.toFixed(2)} ${endInner.y.toFixed(2)}`,
    `A ${innerR} ${innerR} 0 ${largeArc} 0 ${startInner.x.toFixed(2)} ${startInner.y.toFixed(2)}`,
    "Z",
  ].join(" ");
}

function describeTopTextArc(cx: number, cy: number, radius: number, spanDeg: number): string {
  const start = polarToCartesian(cx, cy, radius, -spanDeg / 2);
  const end = polarToCartesian(cx, cy, radius, spanDeg / 2);
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${radius} ${radius} 0 0 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

export function ReadinessWheel({
  overallReadiness,
  topics,
  onJumpToTopic,
}: ReadinessWheelProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [rotationDeg, setRotationDeg] = useState(0);
  const rawId = useId();
  const arcId = `readiness-top-arc-${rawId.replace(/:/g, "")}`;

  const safeTopics = useMemo(
    () =>
      topics.length > 0
        ? topics
        : [{ id: "empty", order: 1, title: "SIN TEMAS", readinessPercent: 0 }],
    [topics]
  );

  const count = safeTopics.length;
  const sliceDeg = 360 / count;
  const halfSlice = sliceDeg / 2;
  const selectedTopic = safeTopics[selectedIndex] ?? safeTopics[0];

  const rotateToIndex = (targetIdx: number) => {
    const wrapped = ((targetIdx % count) + count) % count;
    const currentCenter = selectedIndex * sliceDeg;
    const targetCenter = wrapped * sliceDeg;
    let delta = targetCenter - currentCenter;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;

    setSelectedIndex(wrapped);
    setRotationDeg((prev) => prev - delta);
  };

  const formattedTitle = useMemo(() => {
    const upper = selectedTopic.title.toUpperCase();
    const maxLen = 42;
    const trimmed = upper.length > maxLen ? `${upper.slice(0, maxLen - 1)}…` : upper;
    return `${trimmed} ›`;
  }, [selectedTopic.title]);

  const topArcPath = useMemo(() => describeTopTextArc(CX, CY, TEXT_ARC_R, 150), []);

  const highlightFramePath = useMemo(() => {
    const start = -halfSlice + GAP_DEG / 2;
    const end = halfSlice - GAP_DEG / 2;
    return describeAnnularWedge(CX, CY, INNER_R - 4, OUTER_R + 5, start, end);
  }, [halfSlice]);

  return (
    <div className="apple-card flex flex-col items-center px-6 py-7 sm:px-8">
      <div className="flex w-full items-center justify-between">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.08em] text-zinc-500 uppercase">
            Rueda de preparación
          </p>
          <p className="mt-0.5 text-xs text-zinc-500">
            Pulsa cualquier segmento para inspeccionar el tema
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => rotateToIndex(selectedIndex - 1)}
            aria-label="Tema anterior"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-black/[0.06] bg-[#F5F5F7] text-zinc-700 transition-colors hover:bg-zinc-200/80"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => rotateToIndex(selectedIndex + 1)}
            aria-label="Siguiente tema"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-black/[0.06] bg-[#F5F5F7] text-zinc-700 transition-colors hover:bg-zinc-200/80"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Interactive Radial SVG */}
      <div className="relative mt-2 w-full max-w-[380px] select-none">
        <svg
          viewBox="0 0 400 400"
          className="h-auto w-full overflow-visible"
          role="img"
          aria-label={`Preparación global ${Math.round(overallReadiness)} por ciento`}
        >
          <defs>
            <path id={arcId} d={topArcPath} fill="none" />
          </defs>

          {/* Curved clickable topic title along 12 o'clock top arc */}
          <g
            onClick={() => {
              if (selectedTopic.id !== "empty") {
                onJumpToTopic(selectedTopic.id);
              }
            }}
            className="cursor-pointer"
          >
            <text
              fill="#2B4EFF"
              fontSize="10.5"
              fontWeight="700"
              letterSpacing="0.11em"
              className="transition-opacity hover:opacity-75"
            >
              <textPath
                href={`#${arcId}`}
                startOffset="50%"
                textAnchor="middle"
              >
                {formattedTitle}
              </textPath>
            </text>
          </g>

          {/* Rotating segmented ring */}
          <motion.g
            animate={{ rotate: rotationDeg }}
            transition={{ type: "spring", stiffness: 210, damping: 24, mass: 0.9 }}
            style={{
              transformOrigin: `${CX}px ${CY}px`,
              transformBox: "view-box",
            }}
          >
            {/* Invisible symmetric anchor circle so fill-box and view-box centers both equal (CX, CY) */}
            <circle
              cx={CX}
              cy={CY}
              r={OUTER_R}
              fill="none"
              stroke="none"
              className="pointer-events-none"
            />
            {safeTopics.map((topic, idx) => {
              const centerAngle = idx * sliceDeg;
              const startDeg = centerAngle - halfSlice + GAP_DEG / 2;
              const endDeg = centerAngle + halfSlice - GAP_DEG / 2;
              const isSelected = idx === selectedIndex;

              const bgPath = describeAnnularWedge(
                CX,
                CY,
                INNER_R,
                OUTER_R,
                startDeg,
                endDeg
              );

              const pct = Math.max(0, Math.min(100, topic.readinessPercent));
              const fillOuterR =
                INNER_R + ((OUTER_R - INNER_R) * Math.max(pct, pct > 0 ? 12 : 0)) / 100;
              const fillPath =
                pct > 0
                  ? describeAnnularWedge(CX, CY, INNER_R, fillOuterR, startDeg, endDeg)
                  : null;

              const fillColor =
                pct >= 80 ? "#10B981" : isSelected ? "#2B4EFF" : "#6B84FF";

              return (
                <g
                  key={topic.id}
                  onClick={() => rotateToIndex(idx)}
                  className="cursor-pointer"
                >
                  <path
                    d={bgPath}
                    fill={isSelected ? "#EEF1FF" : "#F1F1F4"}
                    stroke={isSelected ? "#2B4EFF" : "rgba(0,0,0,0.04)"}
                    strokeWidth={isSelected ? 1.25 : 0.75}
                    className="transition-colors duration-200 hover:fill-[#E8ECFF]"
                  />
                  {fillPath && (
                    <path
                      d={fillPath}
                      fill={fillColor}
                      fillOpacity={isSelected ? 0.95 : 0.75}
                    />
                  )}
                </g>
              );
            })}
          </motion.g>

          {/* Fixed 12 o'clock highlight frame */}
          <path
            d={highlightFramePath}
            fill="none"
            stroke="#2B4EFF"
            strokeWidth="2.25"
            strokeLinejoin="round"
            className="pointer-events-none"
          />

          {/* Small indicator dot at 12 o'clock */}
          <circle
            cx={CX}
            cy={CY - OUTER_R - 10}
            r="3"
            fill="#2B4EFF"
            className="pointer-events-none"
          />

          {/* Center readout */}
          <circle
            cx={CX}
            cy={CY}
            r={INNER_R - 8}
            fill="#FFFFFF"
            className="pointer-events-none"
          />
          <text
            x={CX}
            y={CY - 2}
            textAnchor="middle"
            dominantBaseline="central"
            fill="#141416"
            fontSize="44"
            fontWeight="700"
            letterSpacing="-0.03em"
            className="pointer-events-none tabular-nums"
          >
            {Math.round(overallReadiness)}%
          </text>
          <text
            x={CX}
            y={CY + 30}
            textAnchor="middle"
            fill="#71717A"
            fontSize="10.5"
            fontWeight="700"
            letterSpacing="0.14em"
            className="pointer-events-none"
          >
            PREPARACIÓN
          </text>
        </svg>
      </div>

      {/* Selected topic footer strip with direct jump button */}
      <div className="mt-2 flex w-full flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#F5F5F7] px-4 py-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-semibold tracking-[0.08em] text-[#2B4EFF] uppercase">
              Tema {selectedTopic.order} / {count}
            </span>
            <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-[#141416] shadow-2xs tabular-nums">
              {Math.round(selectedTopic.readinessPercent)}% dominado
            </span>
          </div>
          <p className="mt-0.5 truncate text-sm font-semibold text-[#141416]">
            {selectedTopic.title}
          </p>
        </div>

        {selectedTopic.id !== "empty" && (
          <button
            type="button"
            onClick={() => onJumpToTopic(selectedTopic.id)}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-[#141416] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-zinc-800"
          >
            Ir al tema
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
