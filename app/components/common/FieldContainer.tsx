import Label from "@/app/components/common/Label";

interface Properties {
    label: string;
    children: React.ReactNode;
}

export default function FieldContainer({ label, children }: Properties) {
     return (
          <div className="w-full flex justify-between items-center gap-5 max-sm:flex-col max-sm:items-start max-sm:justify-start max-sm:gap-0.75">
               <Label classes="w-1/2 max-sm:w-full">{label}</Label>
               <div className="w-1/2 max-sm:w-full">{children}</div>
          </div>
     );
}