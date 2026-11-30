export const Switch = ({ on, onChange, label, disabled }) => <button role="switch" aria-checked={on} aria-label={label} disabled={disabled} className={`sw2 ${on ? 'on' : ''}`} onClick={() => onChange(!on)}><i /></button>;
export const Row = ({ icon: I, title, desc, col, children }) => (
  <div className={`srow ${col ? 'col' : ''}`}>
    {I && <span className="sicon"><I size={18} /></span>}
    {(title || desc) && <div className="stext">{title && <b>{title}</b>}{desc && <span>{desc}</span>}</div>}
    {children && <div className="sctl">{children}</div>}
  </div>
);
export const Group = ({ title, children }) => <section className="sgroup">{title && <h4>{title}</h4>}<div className="card sbox">{children}</div></section>;
