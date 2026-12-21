import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Header({ isSticky }: { isSticky?: boolean }) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const scrollToTop = () => {
    window.scrollTo({ top: 0 });
  };

  const handleLogout = async () => {
    await signOut();
    navigate("/Home");
  };

  const avatarInitial = (user?.email?.[0] || "U").toUpperCase();

  return (
    <>
      <div
        className={`navbar absolute transition-all ease-in-out ${
          isSticky && window.innerWidth <= 640 ? "duration-250  pb-[60px]" : "duration-0 "
        } bg-base-100 pointer-events-auto shadow-xl shadow-black/20 sticky top-0 z-40`}
      >
        <div className="flex justify-between w-full  ">
          <Link
            to="/Home"
            className="btn btn-ghost mt-2 sm:mt-2 text-2xl font-bold bg-gradient-to-r from-blue-600 via-green-500 to-indigo-400 inline-block text-transparent bg-clip-text "
          >
            TUNISTREAM.CLUB
            <span className="text-gray-500 ml-2 font-normal text-[0.65rem]">v1.01</span>
          </Link>
          <label
            htmlFor="my-drawer"
            className="btn btn-ghost block sm:hidden drawer-button pt-1"
            onClick={scrollToTop}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="35"
              height="35"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="square"
              strokeLinejoin="round"
            >
              <line x1="3" y1="12" x2="21" y2="12"></line>
              <line x1="3" y1="6" x2="21" y2="6"></line>
              <line x1="3" y1="18" x2="21" y2="18"></line>
            </svg>
          </label>
        </div>
        <div className="flex-none gap-2 ">
          <div className="hidden sm:block dropdown dropdown-end">
            <div tabIndex={0} role="button" className="btn btn-ghost avatar gap-2">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M6 9l6 6 6-6" />
              </svg>
              {user ? (
                <div className="avatar placeholder">
                  <div className="bg-primary text-primary-content rounded-full w-10">
                    <span className="text-lg font-bold">{avatarInitial}</span>
                  </div>
                </div>
              ) : (
                <div className="w-10 rounded-full overflow-hidden">
                  <img
                    alt="User avatar"
                    src="https://i.ibb.co/qN55V5Z/360-F-64676383-Ldbmhi-NM6-Ypzb3-FM4-PPu-FP9r-He7ri8-Ju.jpg"
                  />
                </div>
              )}
            </div>

            <ul
              tabIndex={0}
              className="mt-3 p-2 shadow menu menu-sm dropdown-content bg-base-100 rounded-box w-56 z-50"
            >
              {user ? (
                <>
                  <li className="menu-title px-3 py-1 text-xs opacity-70 truncate">
                    {user.email}
                  </li>
                  <li>
                    <Link to="/profile" className="justify-between tracking-wide text-lg">
                      Profile
                    </Link>
                  </li>
                  <li>
                    <Link to="/Settings" className="text-lg tracking-wide">
                      Settings
                    </Link>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="text-lg tracking-wide text-red-500/85"
                    >
                      Logout
                    </button>
                  </li>
                </>
              ) : (
                <>
                  <li>
                    <Link to="/login" className="text-lg tracking-wide font-semibold">
                      Sign In
                    </Link>
                  </li>
                  <li>
                    <Link to="/signup" className="text-lg tracking-wide">
                      Create Account
                    </Link>
                  </li>
                  <li>
                    <Link to="/Settings" className="text-lg tracking-wide">
                      Settings
                    </Link>
                  </li>
                </>
              )}
            </ul>
          </div>
        </div>
      </div>
    </>
  );
}