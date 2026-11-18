import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Camera,
  CheckCircle2,
  ImagePlus,
  Lock,
  Mail,
  Phone,
  Shield,
  UserRound,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { parseRole, ROLE_CONFIG } from '../../lib/roles';
import {
  DEMO_NIN,
  isValidNinFormat,
  lookupNimcByNin,
  simulateFaceMatch,
  type NimcPerson,
} from '../../lib/nimc';

type Step = 'nin' | 'nimc-loading' | 'confirm' | 'face' | 'face-matching' | 'verified';

export function Verify() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const role = parseRole(params.get('role'));
  const config = ROLE_CONFIG[role];

  const [step, setStep] = useState<Step>('nin');
  const [phone, setPhone] = useState('+234 801 234 5678');
  const [email, setEmail] = useState('baron.dickson@email.com');
  const [nin, setNin] = useState(DEMO_NIN);
  const [person, setPerson] = useState<NimcPerson | null>(null);
  const [error, setError] = useState('');
  const [selfie, setSelfie] = useState<string | null>(null);
  const [matchScore, setMatchScore] = useState<number | null>(null);
  const [cameraOn, setCameraOn] = useState(false);
  const [cameraError, setCameraError] = useState('');

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraOn(false);
  };

  useEffect(() => () => stopCamera(), []);

  useEffect(() => {
    if (step !== 'face' || !cameraOn || !videoRef.current || !streamRef.current) return;
    videoRef.current.srcObject = streamRef.current;
    void videoRef.current.play().catch(() => undefined);
  }, [step, cameraOn]);

  const goHid = () => navigate(`/onboarding/hid?role=${role}`);

  const onNinChange = (value: string) => {
    const digits = value.replace(/\D/g, '').slice(0, 11);
    setNin(digits);
    setError('');
  };

  const startNimcLookup = async () => {
    if (!isValidNinFormat(nin)) {
      setError('NIN must be exactly 11 digits (not BVN).');
      return;
    }
    setError('');
    setStep('nimc-loading');
    try {
      const record = await lookupNimcByNin(nin);
      setPerson(record);
      setStep('confirm');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'NIMC lookup failed');
      setStep('nin');
    }
  };

  const startCamera = async () => {
    setCameraError('');
    stopCamera();
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera unavailable — upload a selfie instead.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user' },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOn(true);
    } catch {
      setCameraError('Camera blocked — upload a selfie instead.');
    }
  };

  const captureFromCamera = () => {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 480;
    canvas.height = video.videoHeight || 640;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    setSelfie(canvas.toDataURL('image/jpeg', 0.85));
    stopCamera();
  };

  const onFile = (file: File | null) => {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setSelfie(reader.result);
        stopCamera();
      }
    };
    reader.readAsDataURL(file);
  };

  const runFaceMatch = async () => {
    if (!selfie) return;
    setStep('face-matching');
    const { matchScore: score } = await simulateFaceMatch();
    setMatchScore(score);
    setStep('verified');
  };

  if (step === 'nimc-loading') {
    return (
      <div className="mx-auto flex min-h-[70dvh] w-full max-w-lg flex-col items-center justify-center px-6 py-12 animate-fade-in">
        <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-primary/5">
          <Shield className="h-10 w-10 animate-spin-slow text-ink" />
        </div>
        <h2 className="text-xl font-bold">Looking up NIN…</h2>
        <p className="mt-2 text-center text-sm text-ink/60">
          Mock NIMC call — fetching name, DOB &amp; gender for your {config.shortLabel} identity.
        </p>
        <div className="mt-6 flex items-center gap-2 text-xs text-ink/50">
          <Lock className="h-3.5 w-3.5" /> Prototype only · no real NIMC credentials
        </div>
      </div>
    );
  }

  if (step === 'face-matching') {
    return (
      <div className="mx-auto flex min-h-[70dvh] w-full max-w-lg flex-col items-center justify-center px-6 py-12 animate-fade-in">
        <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-primary/5">
          <Camera className="h-10 w-10 animate-pulse text-ink" />
        </div>
        <h2 className="text-xl font-bold">Matching face…</h2>
        <p className="mt-2 text-center text-sm text-ink/60">
          Checking your selfie against the NIMC photo on file (simulated).
        </p>
      </div>
    );
  }

  if (step === 'verified') {
    return (
      <div className="mx-auto flex min-h-[70dvh] w-full max-w-lg flex-col items-center justify-center px-6 py-12 animate-fade-in">
        <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-success-light pulse-verified">
          <CheckCircle2 className="h-12 w-12 text-success" />
        </div>
        <h2 className="text-xl font-bold text-success">Identity Verified</h2>
        <p className="mt-2 text-center text-sm text-ink/60">
          NIN confirmed via NIMC · face match {matchScore ?? 96}% · ready for {config.hidLabel}.
        </p>
        <div className="mt-8 w-full">
          <Button fullWidth size="lg" variant="success" onClick={goHid}>
            Generate {config.hidLabel}
          </Button>
        </div>
      </div>
    );
  }

  if (step === 'confirm' && person) {
    return (
      <div className="mx-auto flex min-h-[100dvh] w-full max-w-lg flex-col animate-fade-in md:min-h-0 md:py-6">
        <div className="bg-primary px-5 pb-6 pt-10 text-white md:rounded-2xl md:pt-8">
          <p className="text-xs font-medium text-white/60">Step 2 of 3 · NIMC result</p>
          <h1 className="mt-1 text-2xl font-bold">Confirm your details</h1>
          <p className="mt-1 text-sm text-white/70">Fetched from NIN (mock). Not BVN.</p>
        </div>
        <div className="flex-1 space-y-4 px-5 py-5">
          <div className="flex items-center gap-3 rounded-2xl bg-card p-4 shadow-sm ring-1 ring-ink/10">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/5 text-ink">
              <UserRound className="h-7 w-7" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-ink/40">
                {person.photoLabel}
              </p>
              <p className="font-semibold">{person.fullName}</p>
              <p className="text-xs text-ink/50">NIN ····{person.nin.slice(-4)}</p>
            </div>
          </div>
          <dl className="grid grid-cols-2 gap-3 rounded-2xl bg-card p-4 text-sm shadow-sm ring-1 ring-ink/10">
            <div>
              <dt className="text-[10px] font-semibold uppercase text-ink/40">Date of birth</dt>
              <dd className="mt-0.5 font-medium">{person.dateOfBirth}</dd>
            </div>
            <div>
              <dt className="text-[10px] font-semibold uppercase text-ink/40">Gender</dt>
              <dd className="mt-0.5 font-medium">{person.gender}</dd>
            </div>
            <div>
              <dt className="text-[10px] font-semibold uppercase text-ink/40">State of origin</dt>
              <dd className="mt-0.5 font-medium">{person.stateOfOrigin}</dd>
            </div>
            <div>
              <dt className="text-[10px] font-semibold uppercase text-ink/40">LGA</dt>
              <dd className="mt-0.5 font-medium">{person.lga}</dd>
            </div>
          </dl>
          <p className="text-xs text-ink/50">
            Next: a quick face photo to prove you match this NIN record.
          </p>
        </div>
        <div className="space-y-2 border-t border-ink/10 bg-card px-5 py-4 md:rounded-b-2xl">
          <Button fullWidth size="lg" onClick={() => setStep('face')}>
            Looks correct — continue
          </Button>
          <Button
            fullWidth
            variant="ghost"
            onClick={() => {
              setPerson(null);
              setStep('nin');
            }}
          >
            Edit NIN
          </Button>
        </div>
      </div>
    );
  }

  if (step === 'face') {
    return (
      <div className="mx-auto flex min-h-[100dvh] w-full max-w-lg flex-col animate-fade-in md:min-h-0 md:py-6">
        <div className="bg-primary px-5 pb-6 pt-10 text-white md:rounded-2xl md:pt-8">
          <p className="text-xs font-medium text-white/60">Step 3 of 3 · Face check</p>
          <h1 className="mt-1 text-2xl font-bold">Facial verification</h1>
          <p className="mt-1 text-sm text-white/70">
            Prove you match the NIN record — camera preferred, upload OK.
          </p>
        </div>
        <div className="flex-1 space-y-4 px-5 py-5">
          <div className="overflow-hidden rounded-2xl bg-black/90 ring-1 ring-ink/15">
            {selfie ? (
              <img src={selfie} alt="Selfie preview" className="aspect-[3/4] w-full object-cover" />
            ) : cameraOn ? (
              <video ref={videoRef} playsInline muted className="aspect-[3/4] w-full object-cover" />
            ) : (
              <div className="flex aspect-[3/4] flex-col items-center justify-center gap-2 bg-primary/10 text-ink/50">
                <Camera className="h-10 w-10" />
                <p className="text-xs">Take or upload a clear face photo</p>
              </div>
            )}
          </div>

          {cameraError && <p className="text-xs text-accent">{cameraError}</p>}

          <div className="grid grid-cols-2 gap-2">
            {!selfie && !cameraOn && (
              <Button fullWidth onClick={() => void startCamera()}>
                <span className="inline-flex items-center gap-1.5">
                  <Camera className="h-4 w-4" /> Open camera
                </span>
              </Button>
            )}
            {cameraOn && !selfie && (
              <Button fullWidth onClick={captureFromCamera}>
                Capture
              </Button>
            )}
            <Button
              fullWidth
              variant={selfie || cameraOn ? 'secondary' : 'secondary'}
              onClick={() => fileRef.current?.click()}
            >
              <span className="inline-flex items-center gap-1.5">
                <ImagePlus className="h-4 w-4" /> Upload
              </span>
            </Button>
            {selfie && (
              <Button
                fullWidth
                variant="ghost"
                onClick={() => {
                  setSelfie(null);
                  setCameraError('');
                }}
              >
                Retake
              </Button>
            )}
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            capture="user"
            className="hidden"
            onChange={(e) => onFile(e.target.files?.[0] ?? null)}
          />
          <div className="flex items-start gap-2 rounded-xl bg-primary/5 p-3 text-xs text-ink/60">
            <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            Face is only used to authenticate that you match the NIN / NIMC record. Mock match in this
            prototype.
          </div>
        </div>
        <div className="border-t border-ink/10 bg-card px-5 py-4 md:rounded-b-2xl">
          <Button fullWidth size="lg" disabled={!selfie} onClick={() => void runFaceMatch()}>
            Match face to NIN
          </Button>
        </div>
      </div>
    );
  }

  // Step: nin (contact + NIN entry)
  return (
    <div className="mx-auto flex min-h-[100dvh] w-full max-w-lg flex-col animate-fade-in md:min-h-0 md:py-6">
      <div className="bg-primary px-5 pb-6 pt-10 text-white md:rounded-2xl md:pt-8">
        <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-white/80">
          {config.shortLabel} onboarding
        </div>
        <p className="text-xs font-medium text-white/60">Step 1 of 3 · NIN</p>
        <h1 className="mt-1 text-2xl font-bold">Identity Verification</h1>
        <p className="mt-1 text-sm text-white/70">{config.verifySubtitle}</p>
      </div>
      <div className="flex-1 space-y-4 px-5 py-5">
        <label className="block">
          <span className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-ink/60">
            <Phone className="h-3.5 w-3.5" /> Phone
          </span>
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full rounded-xl border border-ink/15 bg-card px-4 py-3 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
          />
        </label>
        <label className="block">
          <span className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-ink/60">
            <Mail className="h-3.5 w-3.5" /> Email
          </span>
          <input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl border border-ink/15 bg-card px-4 py-3 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
          />
        </label>

        <label className="block">
          <span className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-ink/60">
            <Shield className="h-3.5 w-3.5" /> National Identification Number (NIN)
          </span>
          <input
            inputMode="numeric"
            autoComplete="off"
            placeholder="11 digits"
            value={nin}
            onChange={(e) => onNinChange(e.target.value)}
            maxLength={11}
            className="w-full rounded-xl border border-ink/15 bg-card px-4 py-3 font-mono text-sm tracking-wider outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
          />
          <p className="mt-1.5 text-xs text-ink/50">
            Type your NIN (11 digits). Not BVN. Required for Housing ID / Market identity.
          </p>
        </label>

        {error && <p className="text-xs font-medium text-accent">{error}</p>}

        <div className="flex items-start gap-2 rounded-xl bg-primary/5 p-3 text-xs text-ink/60">
          <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          We call NIMC (mocked) with your NIN, then confirm with a face photo. No document upload.
        </div>
      </div>
      <div className="border-t border-ink/10 bg-card px-5 py-4 md:rounded-b-2xl">
        <Button fullWidth size="lg" disabled={!isValidNinFormat(nin)} onClick={() => void startNimcLookup()}>
          Look up NIN with NIMC
        </Button>
      </div>
    </div>
  );
}
