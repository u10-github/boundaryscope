import { APP_NAME, ROUTES } from "../constants";

type HeaderProps = {
  taskCount: number;
};

export const Header = ({ taskCount }: HeaderProps) => {
  return (
    <header className="app-header">
      <h1>{APP_NAME}</h1>
      <nav>
        <a href={ROUTES.home}>Home</a>
        <a href={ROUTES.tasks}>Tasks ({taskCount})</a>
        <a href={ROUTES.settings}>Settings</a>
      </nav>
    </header>
  );
};
