import type { CallsResponse } from "@/lib/contract";
import { telLink } from "@/lib/ui/format";
import { callButton } from "@/lib/ui/styles";
import { PhoneIcon } from "../icons";

/** Someone sounded unwell on the phone. This sits above everything else. */
export function Alerts({ alerts }: { alerts: CallsResponse["alerts"] }) {
  return (
    <>
      {alerts.map((alert) => (
        <div key={alert.callId} role="alert" className="mb-6 rounded-2xl bg-problem px-4 py-4 text-white">
          <p className="font-display text-2xl font-bold">Please call {alert.name} now</p>
          <p className="mb-3">They did not sound well on the phone.</p>
          {alert.phone ? (
            <a href={telLink(alert.phone)} className={`${callButton} w-full`}>
              <PhoneIcon />
              Call {alert.name}
            </a>
          ) : (
            <p className="font-semibold">Find their number in your phone and call them.</p>
          )}
        </div>
      ))}
    </>
  );
}
