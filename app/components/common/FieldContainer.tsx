import Label from "@/app/components/common/Label";

interface Properties {
    label: string;
    children: React.ReactNode;
}

export default function FieldContainer({ label, children }: Properties) {
     return (
          <div className="w-full flex justify-between items-center gap-5">
               <Label classes="w-1/2">{label}</Label>
               <div className="w-1/2">{children}</div>
          </div>
     );
}