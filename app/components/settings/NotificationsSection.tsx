"use client";
import Button from "@/app/components/common/Button";
import FieldContainer from "@/app/components/common/FieldContainer";
import Switch from "@/app/components/common/Switch";

export default function NotificationsSection({ onClose, onError, onWarning, onSuccess }: any) {
    return (
        <div className="flex flex-col justify-between gap-3 h-full">
            <div className="space-y-3">
                <strong className="block text-lg font-semibold text-gray-800 dark:text-white">Notification Preferences</strong>

                <FieldContainer label="Email Address Changes">
                    <Switch on={true} onChange={(checked: boolean) => {}} classes="ml-auto mr-0" />
                </FieldContainer>

                <FieldContainer label="Password Changes">
                    <Switch on={true} onChange={(checked: boolean) => {}} classes="ml-auto mr-0" />
                </FieldContainer>

                <FieldContainer label="MFA Changes">
                    <Switch on={true} onChange={(checked: boolean) => {}} classes="ml-auto mr-0" />
                </FieldContainer>
            </div>

            <div className="w-full flex gap-3">
                <Button classes="w-1/2">Save Changes</Button>
                <Button variant="secondary" classes="w-1/2" onClick={onClose}>Close</Button>
            </div>
        </div>
    );
}