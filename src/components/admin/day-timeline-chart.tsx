"use client";

// 日ごとの画面に出す「時間帯ごとの混み具合」の図（計算は lib/day-timeline.ts）。
// 1時間ごとに、お部屋の使用数（色分けの積み上げ）と受付の組数（お預け・お迎え）を出す。

import { ROOM_LIMIT, WEB_ROOM_LIMIT } from "@/lib/capacity";
import { STAY_CHECKOUT_WINDOW_LABEL, type DayTimeline } from "@/lib/day-timeline";

const BAR_AREA_PX = 140;

export default function DayTimelineChart({ timeline }: { timeline: DayTimeline }) {
  const { slots, peak, peakLabel, unscheduledCheckouts, stayingOverDogs } = timeline;
  if (peak === 0 && unscheduledCheckouts === 0) return null;
  const scale = BAR_AREA_PX / ROOM_LIMIT;
  const hasCheckout = slots.some((s) => s.checkout > 0);
  const hasDay = slots.some((s) => s.day > 0);
  const hasStay = slots.some((s) => s.stay > 0);

  return (
    <div className="bg-white rounded-xl p-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
        <h3 className="text-sm font-medium text-gray-700 whitespace-nowrap">時間帯ごとのお部屋</h3>
        <span className="text-xs text-gray-500">
          いちばん埋まる時間 <span className="font-medium text-gray-800 font-dm">{peak}</span>/{ROOM_LIMIT}室（{peakLabel}）
        </span>
      </div>

      {/* 凡例 */}
      <div className="flex flex-wrap gap-x-3 gap-y-1 mt-2 text-[10px] text-gray-500">
        {hasCheckout && (
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-gray-300" />
            {stayingOverDogs > 0 ? "お帰り待ち・連泊中" : "お帰り待ち"}
          </span>
        )}
        {hasDay && (
          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-[#D9A066]" />日帰り</span>
        )}
        {hasStay && (
          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-purple-400" />今夜の宿泊</span>
        )}
      </div>

      {/* 棒グラフ */}
      <div className="relative mt-3" style={{ height: BAR_AREA_PX + 14 }}>
        {[ROOM_LIMIT, WEB_ROOM_LIMIT].map((v) => (
          <div
            key={v}
            className="absolute left-0 right-0 border-t border-dashed border-gray-300"
            style={{ bottom: v * scale }}
          >
            <span className="absolute right-0 -top-3.5 text-[9px] text-gray-400 bg-white pl-1">
              {v === ROOM_LIMIT ? `${v}室` : `Web上限${v}`}
            </span>
          </div>
        ))}
        <div className="absolute inset-0 flex items-end gap-[3px]">
          {slots.map((s) => (
            <div key={s.hour} className="flex-1 flex flex-col items-stretch justify-end h-full">
              {s.total > 0 && (
                <span className="text-[10px] text-center font-dm text-gray-700 leading-none mb-0.5">{s.total}</span>
              )}
              {s.stay > 0 && <div className="bg-purple-400 rounded-t-sm" style={{ height: s.stay * scale }} />}
              {s.day > 0 && (
                <div className={`bg-[#D9A066] ${s.stay > 0 ? "" : "rounded-t-sm"}`} style={{ height: s.day * scale }} />
              )}
              {s.checkout > 0 && (
                <div
                  className={`bg-gray-300 ${s.stay + s.day > 0 ? "" : "rounded-t-sm"}`}
                  style={{ height: s.checkout * scale }}
                />
              )}
            </div>
          ))}
        </div>
      </div>
      <div className="flex gap-[3px] border-t border-gray-300 pt-0.5">
        {slots.map((s) => (
          <span key={s.hour} className="flex-1 text-center text-[10px] text-gray-500 font-dm">{s.hour}</span>
        ))}
      </div>

      {/* 受付の組数 */}
      <div className="mt-2 space-y-0.5">
        <div className="flex gap-[3px] items-start">
          {slots.map((s) => (
            <span key={s.hour} className="flex-1 text-center text-[10px] text-sky-700 font-dm">
              {s.dropOffs > 0 ? (
                <>
                  預{s.dropOffs}
                  <span className="block text-[10px] text-sky-600/80">{s.dropOffDogs}頭</span>
                </>
              ) : ""}
            </span>
          ))}
        </div>
        <div className="flex gap-[3px] items-start">
          {slots.map((s) => (
            <span key={s.hour} className="flex-1 text-center text-[10px] text-rose-700 font-dm">
              {s.pickUps > 0 ? (
                <>
                  迎{s.pickUps}
                  <span className="block text-[10px] text-rose-600/80">{s.pickUpDogs}頭</span>
                </>
              ) : ""}
            </span>
          ))}
        </div>
      </div>

      <p className="mt-2 text-[10px] text-gray-400 leading-relaxed">
        棒の数字は頭数（1頭1室）。預・迎の上の数字は組数（その時間に来る組）、下の「〇頭」はその頭数＝お部屋の増減と同じ数です。
        {unscheduledCheckouts > 0 && (
          <>
            <br />
            時刻の決まっていない宿泊のお帰りが<span className="text-rose-700">{unscheduledCheckouts}組</span>
            （{STAY_CHECKOUT_WINDOW_LABEL}のどこか）。お部屋は11時までいるものとして数えています。
          </>
        )}
      </p>
    </div>
  );
}
