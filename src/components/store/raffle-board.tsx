"use client";

import type { CSSProperties } from "react";
import { readableText } from "@/lib/color";
import { formatBs } from "@/lib/format";

export type BoardNumber = {
  number: number;
  status: string;
  buyer_name?: string | null;
  buyer_phone?: string | null;
  display?: string | null;
};

export type BoardRaffle = {
  id: string;
  title: string;
  description?: string | null;
  rules?: string | null;
  image_url?: string | null;
  prize_image_url?: string | null;
  price_per_number: number;
  total_numbers: number;
  draw_at?: string | null;
  status: string;
  columns_count: number;
  card_bg: string;
  accent: string;
  available_color: string;
  reserved_color: string;
  paid_color: string;
  occupied_display: string;
  occupied_emoji: string;
  show_buyer_names?: boolean;
  winners_count?: number;
  winning_numbers?: number[];
  drawn_at?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  numbers: BoardNumber[];
};

const WINE = "#7a1f3d";
const WINE_DEEP = "#6f1d38";
const WINE_SOFT = "#a83250";
const GOLD = "#d4af37";
const GOLD_SOFT = "#f3e3b3";
const CREAM = "#fff8fa";
const INK = "#3b2b33";
const MUTED = "#8a737d";
const HAIRLINE = "#ecd6de";
const PINK_CHIP = "#fdeaf1";
const PINK_BORDER = "#f4b8d0";
const FUCHSIA = "#c2185b";

export function RaffleBoard({
  raffle,
  selected,
  onNumberClick,
  admin = false,
}: {
  raffle: BoardRaffle;
  selected?: number[];
  onNumberClick?: (n: number) => void;
  admin?: boolean;
}) {
  const columns = Math.min(Math.max(raffle.columns_count || 10, 4), 20);
  const prize = raffle.prize_image_url || raffle.image_url;
  const accent = raffle.accent || GOLD;
  const winningNumbers = raffle.winning_numbers ?? [];

  const gridStyle: CSSProperties = {
    display: "grid",
    gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
    gap: 6,
  };

  return (
    <div
      style={{
        overflow: "hidden",
        borderRadius: 20,
        border: `1px solid ${HAIRLINE}`,
        background: CREAM,
        boxShadow: "0 18px 40px -26px rgba(122,31,61,0.45)",
      }}
    >
      {/* Cabecera */}
      <div
        style={{
          background: `linear-gradient(135deg, ${WINE_DEEP} 0%, ${WINE_SOFT} 100%)`,
          padding: "16px 16px 14px",
          color: "#ffffff",
        }}
      >
        <div
          style={{
            textAlign: "center",
            fontSize: 11,
            letterSpacing: 4,
            textTransform: "uppercase",
            color: GOLD_SOFT,
            fontWeight: 600,
          }}
        >
          WePink
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-end",
            gap: 12,
            marginTop: 8,
          }}
        >
          <div style={{ minWidth: 0 }}>
            <div
              style={{
                fontFamily: "var(--font-editorial), Georgia, serif",
                fontSize: 46,
                lineHeight: 0.95,
                fontWeight: 700,
              }}
            >
              Rifa
            </div>
            {raffle.title ? (
              <div
                style={{
                  fontSize: 12,
                  color: "rgba(255,255,255,0.85)",
                  marginTop: 6,
                  maxWidth: 220,
                }}
              >
                {raffle.title}
              </div>
            ) : null}
          </div>

          <div
            style={{
              background: "rgba(255,255,255,0.12)",
              border: `1px solid rgba(243,227,179,0.55)`,
              borderRadius: 14,
              padding: "8px 12px",
              maxWidth: 172,
              flex: "0 0 auto",
            }}
          >
            <div style={{ fontSize: 12, fontWeight: 800, color: GOLD_SOFT }}>
              Una sola ganadora
            </div>
            <div
              style={{
                fontSize: 10,
                lineHeight: 1.3,
                color: "rgba(255,255,255,0.92)",
                marginTop: 2,
              }}
            >
              La ganadora tiene opción a elegir entre:
            </div>
          </div>
        </div>
      </div>

      {/* Cuerpo: números a la izquierda, premios a la derecha */}
      <div
        style={{
          display: "flex",
          gap: 12,
          padding: 14,
          alignItems: "flex-start",
        }}
      >
        <div style={{ flex: "1 1 62%", minWidth: 0 }}>
          <div style={gridStyle}>
            {raffle.numbers.map((n) => {
              const occupied = n.status !== "available";
              const isSelected = selected?.includes(n.number);
              const isWinner = winningNumbers.includes(n.number);

              let bg = "#ffffff";
              let color: string = WINE;
              let border = `1px solid ${HAIRLINE}`;
              if (occupied) {
                bg = PINK_CHIP;
                color = FUCHSIA;
                border = `1px solid ${PINK_BORDER}`;
              }
              if (isSelected) {
                bg = accent;
                color = readableText(accent);
                border = "1px solid transparent";
              }

              const style: CSSProperties = {
                background: bg,
                color,
                border,
                borderRadius: 10,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                height: 34,
                fontSize: occupied ? 15 : 12,
                fontWeight: isWinner ? 800 : 700,
                fontVariantNumeric: "tabular-nums",
                boxShadow: isWinner
                  ? `0 0 0 2px ${GOLD}, 0 0 0 4px rgba(212,175,55,0.35)`
                  : undefined,
                cursor: !occupied && onNumberClick ? "pointer" : "default",
              };

              const content = occupied
                ? admin
                  ? n.buyer_name ?? "—"
                  : "💖"
                : n.number;

              const title =
                admin && occupied
                  ? `${n.buyer_name ?? ""} ${n.buyer_phone ?? ""} · ${n.status}`
                  : undefined;

              if (!occupied && onNumberClick) {
                return (
                  <button
                    key={n.number}
                    type="button"
                    title={title}
                    onClick={() => onNumberClick(n.number)}
                    style={style}
                  >
                    {content}
                  </button>
                );
              }
              return (
                <span key={n.number} title={title} style={style}>
                  {content}
                </span>
              );
            })}
          </div>

          {raffle.rules ? (
            <p
              style={{
                marginTop: 10,
                fontSize: 10,
                lineHeight: 1.35,
                color: MUTED,
                whiteSpace: "pre-line",
              }}
            >
              {raffle.rules}
            </p>
          ) : null}
        </div>

        <div
          style={{
            flex: "1 1 38%",
            minWidth: 0,
            display: "flex",
            flexDirection: "column",
            gap: 10,
          }}
        >
          <div
            style={{
              borderRadius: 16,
              overflow: "hidden",
              border: `1px solid ${HAIRLINE}`,
              background: "#ffffff",
              boxShadow: "0 12px 26px -18px rgba(122,31,61,0.5)",
            }}
          >
            <div
              style={{
                width: "100%",
                aspectRatio: "4 / 3",
                background: `linear-gradient(135deg, ${GOLD_SOFT}, #f7d6e0)`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 40,
                overflow: "hidden",
              }}
            >
              {prize ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={prize}
                  alt={raffle.title}
                  crossOrigin="anonymous"
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                    display: "block",
                  }}
                />
              ) : (
                "🎁"
              )}
            </div>
            <div style={{ padding: "8px 10px" }}>
              <span
                style={{
                  display: "inline-block",
                  background: WINE,
                  color: "#ffffff",
                  borderRadius: 999,
                  padding: "4px 12px",
                  fontSize: 12,
                  fontWeight: 700,
                  maxWidth: "100%",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                  verticalAlign: "middle",
                }}
              >
                {raffle.title}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Pastilla de precio */}
      <div style={{ padding: "0 14px 16px" }}>
        <div
          style={{
            display: "inline-flex",
            flexDirection: "column",
            background: "#ffffff",
            border: `1px solid ${HAIRLINE}`,
            borderRadius: 16,
            padding: "8px 18px",
            boxShadow: "0 12px 26px -18px rgba(122,31,61,0.45)",
          }}
        >
          <span
            style={{
              fontSize: 10,
              textTransform: "uppercase",
              letterSpacing: 2,
              color: MUTED,
              fontWeight: 600,
            }}
          >
            Valor del número:
          </span>
          <span style={{ fontSize: 30, lineHeight: 1.1, fontWeight: 800, color: WINE }}>
            {formatBs(raffle.price_per_number)}
          </span>
        </div>
      </div>

      {raffle.status === "finished" && winningNumbers.length > 0 ? (
        <div style={{ padding: "0 14px 16px" }}>
          <div
            style={{
              borderRadius: 16,
              border: `2px solid ${GOLD}`,
              background: "rgba(212,175,55,0.12)",
              padding: 14,
              textAlign: "center",
            }}
          >
            <p
              style={{
                fontSize: 10,
                fontWeight: 700,
                letterSpacing: 2,
                textTransform: "uppercase",
                color: MUTED,
              }}
            >
              Resultado
            </p>
            <p
              style={{
                marginTop: 2,
                fontFamily: "var(--font-editorial), Georgia, serif",
                fontSize: 16,
                color: INK,
              }}
            >
              🏆 {winningNumbers.length > 1 ? "Números ganadores" : "Número ganador"}
            </p>
            <p
              style={{
                marginTop: 4,
                fontFamily: "var(--font-editorial), Georgia, serif",
                fontSize: 34,
                lineHeight: 1,
                color: INK,
                fontWeight: 700,
              }}
            >
              {winningNumbers.join(" · ")}
            </p>
            {winningNumbers.some(
              (number) => raffle.numbers.find((n) => n.number === number)?.buyer_name,
            ) ? (
              <p style={{ marginTop: 4, fontSize: 12, fontWeight: 600, color: MUTED }}>
                {winningNumbers
                  .map(
                    (number) =>
                      raffle.numbers.find((n) => n.number === number)?.buyer_name,
                  )
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}