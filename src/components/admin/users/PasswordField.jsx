import { useState } from "react";

import { Eye, EyeOff } from "lucide-react";

import { inputClass } from "../articles/articleEditorStyles";

export default function PasswordField({ id, value, onChange, placeholder, ...rest }) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <input
        id={id}
        type={visible ? "text" : "password"}
        autoComplete="new-password"
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className={`${inputClass} pr-14`}
        {...rest}
      />

      <button
        type="button"
        onClick={() => setVisible((current) => !current)}
        aria-label={visible ? "Hide password" : "Show password"}
        className="absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full text-[#858e9a] transition-colors hover:bg-[#e7e9ed] hover:text-[#16181d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638]"
      >
        {visible ? <EyeOff size={17} /> : <Eye size={17} />}
      </button>
    </div>
  );
}