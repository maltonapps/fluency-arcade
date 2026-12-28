import { data } from "react-router";

/** The home page isn't built yet, so its address answers as an unknown one does: a 404, shown by root.tsx. */
export function loader() {
  // eslint-disable-next-line @typescript-eslint/only-throw-error -- React Router's way to answer a status from a loader.
  throw data(null, { status: 404 });
}

export default function Home() {
  return null;
}
