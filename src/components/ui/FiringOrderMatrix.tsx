import { Flame } from 'lucide-react';
import { useSimulationStore } from '../../store/useSimulationStore';
import { toPersianDigits } from '../../utils/persianFormat';

const CYLINDERS = [
  { id: 1, phaseOffset: 0 },
  { id: 2, phaseOffset: 180 },
  { id: 3, phaseOffset: 540 },
  { id: 4, phaseOffset: 360 },
];

function getStrokeLabel(angle: number) {
  if (angle < 180) return { name: 'مکش', isPower: false };
  if (angle < 360) return { name: 'تراکم', isPower: false };
  if (angle < 540) return { name: 'احتراق', isPower: true };
  return { name: 'تخلیه', isPower: false };
}

export function FiringOrderMatrix() {
  const crankAngle = useSimulationStore((s) => s.crankAngle);

  return (
    <div className="space-y-3 rounded-xl border border-white/[0.08] bg-[#121314]/70 p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-medium text-[#ececee]">
          <Flame size={15} strokeWidth={1.5} className="text-[#d97724]" />
          <span>وضعیت زنده سیلندرها (ترتیب احتراق ۱-۳-۴-۲)</span>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-2">
        {CYLINDERS.map((cyl) => {
          const localAngle = (((crankAngle + cyl.phaseOffset) % 720) + 720) % 720;
          const status = getStrokeLabel(localAngle);

          return (
            <div
              key={cyl.id}
              className={`rounded-lg border p-2.5 text-center transition-colors ${
                status.isPower
                  ? 'border-[#d97724] bg-[#d97724]/15'
                  : 'border-white/[0.08] bg-[#18191b]'
              }`}
            >
              <div className="mb-1 text-[11px] text-[#9c9ea4]">
                سیلندر {toPersianDigits(cyl.id)}
              </div>
              <div
                className={`text-xs font-medium ${
                  status.isPower ? 'text-[#d97724]' : 'text-[#ececee]'
                }`}
              >
                {status.name}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}