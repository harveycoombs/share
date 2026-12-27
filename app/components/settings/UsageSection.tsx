import { useContext, useEffect, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCircleNotch } from "@fortawesome/free-solid-svg-icons";
import { AnimatePresence } from "motion/react";

import { UserContext } from "@/app/context/UserContext";
import { formatBytes } from "@/lib/utils";
import Divider from "@/app/components/common/Divider";
import Button from "@/app/components/common/Button";
import UploadHistory from "@/app/components/popups/UploadHistory";

export default function UsageSection({ onClose, onError }: any) {
    const user = useContext(UserContext);

    const [loading, setLoading] = useState<boolean>(true);
    const [total, setTotal] = useState<number>(0);
    const [size, setSize] = useState<number>(0);

    const [historyIsVisible, setHistoryIsVisible] = useState<boolean>(false);
    
    useEffect(() => {
        setLoading(true);

        (async () => {
            const response = await fetch("/api/user/usage");
            const { total, size, error }: any = await response.json();

            setLoading(false);

            if (!response.ok) {
                onError(error || "Failed to fetch usage data");
                return;
            }

            setTotal(total ?? 0);
            setSize(size ?? 0);
        })();
    }, []);

    const limit = user?.subscriptionStartDate?.length ? 21474836480 : 2147483648;

    return (
        <div className="flex flex-col justify-between gap-3 h-full">
            <div className="space-y-3">
                <strong className="block text-lg font-semibold text-gray-800 dark:text-white">Your Usage &mdash; {new Date().toLocaleString(undefined, { year: "numeric", month: "short" })}</strong>
            
                {loading ? (
                    <p className="text-sm font-medium">
                        <FontAwesomeIcon icon={faCircleNotch} className="animate-spin mr-1.25" />
                        Loading your usage data...
                    </p>
                ) : (
                    <>
                        <div className="flex items-center gap-1.25">
                            <strong className="font-semibold text-gray-800 dark:text-white">{formatBytes(size)}</strong>
                            <p className="text-xs font-medium">used, of {formatBytes(limit)} available</p>
                        </div>

                        <progress value={size} max={limit}></progress>

                        <Divider />

                        <div className="flex items-center justify-between max-sm:flex-col max-sm:items-start max-sm:justify-start max-sm:gap-3">
                            <p>You have uploaded {total} item{total === 1 ? "" : "s"} this month</p>
                            <Button classes="max-sm:w-full" onClick={() => setHistoryIsVisible(true)}>View History</Button>
                        </div>
                    </>
                )}
            </div>

            <AnimatePresence>
                {historyIsVisible && <UploadHistory onClose={() => setHistoryIsVisible(false)} />}
            </AnimatePresence>
        </div>
    );
}