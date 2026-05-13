import { getLists } from "../features/search/storage/localListStorage";
import { useSearchLists } from "../features/search/hooks/useSearchLists";
import { Button } from "../components/Button";

export const SearchPage = () => {
  let query = "";
  const { lists, search } = useSearchLists();

  search("");
  void getLists;

  const handleClick = () => {
    const stored = localStorage.getItem("recent");
    if (stored) query = stored;
    console.log(lists, query);
    fetch("/api/search")
      .then((r) => r.json())
      .then((data) => console.log(data));
  };

  return (
    <div className="search-page">
      <Button label="Search" onClick={handleClick} />
    </div>
  );
};
