import Popup from "@/app/components/common/Popup";
import Button from "@/app/components/common/Button";

interface Properties {
    onClose: () => void;
}

export default function AccountPrompt({ onClose }: Properties) {
    return (
        <Popup title="Share Account" onClose={onClose}>
            <div className="w-80 max-w-full">
                <strong className="block text-center text-lg font-semibold mt-5 text-gray-800 dark:text-white">Get More out of Share</strong>

                <p className="font-medium text-sm text-center text-gray-400 mt-1 mb-5 dark:text-zinc-500">Log in or create an account to access<br/>more features</p>

                <Button url="/signin" classes="block w-full">Sign In</Button>
                <Button url="/signup" classes="block w-full mt-3" variant="secondary">Sign Up</Button>
            </div>
        </Popup>
    );
}