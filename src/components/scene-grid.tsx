import Link from "next/link";
import { SCENES } from "@/lib/scenes";

// 並びは src/lib/scenes.ts の1か所で持つ（メニュー・記事末と同じ）。12-15 S107 CEO
const scenes = SCENES;

export function SceneGrid() {
  return (
    <section id="scenes" className="py-12 lg:py-16 px-6 bg-[#F7F5F0] border-t border-border scroll-mt-20">
      <div className="max-w-5xl mx-auto">
        <h2 className="text-text text-center mb-2" style={{ fontSize: "clamp(22px, 4vw, 28px)", fontWeight: 400 }}>
          予定のある日に、愛犬を預ける
        </h2>
        <p className="text-center text-[#8F7B65] mb-8" style={{ fontSize: "14px", lineHeight: 1.8 }}>
          犬と入れない場所こそ、DogHubの出番。<br className="sm:hidden" />
          行きたい場所から選べます。
        </p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {scenes.map((s) => (
            <Link
              key={s.href}
              href={s.href}
              className="block p-5 bg-white border border-border rounded-xl hover:border-accent transition-colors group"
            >
              <h3 className="text-text group-hover:text-accent transition-colors mb-1" style={{ fontSize: "16px", fontWeight: 500 }}>
                {s.label}
              </h3>
              <p className="text-[#8F7B65]" style={{ fontSize: "13px", lineHeight: 1.6 }}>{s.desc}</p>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
