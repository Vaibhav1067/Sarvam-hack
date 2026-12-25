/** A few plain line icons drawn for this app. All are decorative: the text beside them speaks. */

type IconProps = { className?: string };

function Icon({ className = "size-6", children }: IconProps & { children: React.ReactNode }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}

export const PhoneIcon = (props: IconProps) => (
  <Icon {...props}>
    <path
      fill="currentColor"
      d="M6.6 3.5h2.6l1.5 4.6-2 1.4a12 12 0 0 0 5.8 5.8l1.4-2 4.6 1.5v2.6a2.1 2.1 0 0 1-2.3 2.1C10.6 18.9 5.1 13.4 4.5 5.8a2.1 2.1 0 0 1 2.1-2.3Z"
    />
  </Icon>
);
export const PlayIcon = (props: IconProps) => (
  <Icon {...props}>
    <path fill="currentColor" d="M8 5.5v13l10.5-6.5Z" />
  </Icon>
);
export const PauseIcon = (props: IconProps) => (
  <Icon {...props}>
    <path strokeWidth="4" d="M8.5 6v12M15.5 6v12" />
  </Icon>
);
export const BackPartIcon = (props: IconProps) => (
  <Icon {...props}>
    <path fill="currentColor" d="M19 6v12l-9-6Z" />
    <path strokeWidth="3" d="M6 6v12" />
  </Icon>
);
export const NextPartIcon = (props: IconProps) => (
  <Icon {...props}>
    <path fill="currentColor" d="M5 6v12l9-6Z" />
    <path strokeWidth="3" d="M18 6v12" />
  </Icon>
);
export const MicIcon = (props: IconProps) => (
  <Icon {...props}>
    <rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" />
    <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3M8.5 21h7" />
  </Icon>
);
export const VideoIcon = (props: IconProps) => (
  <Icon {...props}>
    <rect x="3" y="6.5" width="12" height="11" rx="2.5" fill="currentColor" />
    <path fill="currentColor" d="M18 11l3-2.2v6.4L18 13Z" />
  </Icon>
);
export const StopIcon = (props: IconProps) => (
  <Icon {...props}>
    <rect x="7" y="7" width="10" height="10" rx="1.5" fill="currentColor" />
  </Icon>
);
export const MessageIcon = (props: IconProps) => (
  <Icon {...props}>
    <path d="M4 20l1.3-3.9A8 8 0 1 1 8 18.8Z" />
  </Icon>
);
export const ArrowBackIcon = (props: IconProps) => (
  <Icon {...props}>
    <path d="M11 5l-7 7 7 7M5 12h15" />
  </Icon>
);
