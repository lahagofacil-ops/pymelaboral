import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, AlertCircle, Info } from "lucide-react";
import { cn } from "@/lib/utils";

type AlertLevel = "urgente" | "importante" | "info";

interface AlertCardProps {
  title: string;
  description: string;
  level: AlertLevel;
  action?: string;
  href?: string;
}

const levelConfig: Record<
  AlertLevel,
  { icon: typeof AlertTriangle; color: string; bgColor: string; badgeVariant: string }
> = {
  urgente: {
    icon: AlertTriangle,
    color: "text-red-600",
    bgColor: "bg-red-50 border-red-200",
    badgeVariant: "bg-red-100 text-red-700",
  },
  importante: {
    icon: AlertCircle,
    color: "text-orange-600",
    bgColor: "bg-orange-50 border-orange-200",
    badgeVariant: "bg-orange-100 text-orange-700",
  },
  info: {
    icon: Info,
    color: "text-blue-600",
    bgColor: "bg-blue-50 border-blue-200",
    badgeVariant: "bg-blue-100 text-blue-700",
  },
};

export function AlertCard({
  title,
  description,
  level,
}: AlertCardProps) {
  const config = levelConfig[level];
  const Icon = config.icon;

  return (
    <Card className={cn("border", config.bgColor)}>
      <CardContent className="flex items-start gap-3 p-4">
        <Icon className={cn("mt-0.5 h-5 w-5 shrink-0", config.color)} />
        <div className="flex-1">
          <div className="mb-1 flex items-center gap-2">
            <p className="text-sm font-medium">{title}</p>
            <Badge className={cn("text-xs", config.badgeVariant)}>
              {level === "urgente"
                ? "Urgente"
                : level === "importante"
                  ? "Importante"
                  : "Info"}
            </Badge>
          </div>
          <p className="text-sm text-gray-600">{description}</p>
        </div>
      </CardContent>
    </Card>
  );
}
