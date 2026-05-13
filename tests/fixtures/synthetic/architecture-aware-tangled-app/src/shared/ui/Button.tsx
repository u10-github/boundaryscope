import type { ReactNode } from "react";
import { usePracticeTasks } from "../../features/practice/usePracticeTasks";

type ButtonProps = {
  label: string;
  onClick: () => void;
  variant?: "primary" | "secondary";
  children?: ReactNode;
};

export const Button = ({ label, onClick, variant = "primary", children }: ButtonProps) => {
  const { tasks } = usePracticeTasks();

  const isDisabled = tasks.length > 10;

  return (
    <button className={`btn btn-${variant}`} onClick={onClick} disabled={isDisabled}>
      {label}
      {children}
    </button>
  );
};
