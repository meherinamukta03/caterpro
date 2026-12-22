'use client';

import { Camera, LoaderCircle, Pencil, Save, UserRound, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';

import { authClient } from '@/lib/auth-client';
import { PROFILE_IMAGE_ACCEPT, PROFILE_IMAGE_MAX_BYTES, getMyProfile, updateMyProfile, uploadMyProfileImage, type AccountProfile } from '@/services/profile.service';

type EditableProfile = Pick<AccountProfile, 'name' | 'image' | 'phone' | 'address'> & Partial<Pick<
  AccountProfile,
  'businessName' | 'businessDescription' | 'businessPhone' | 'businessAddress' | 'businessImage'
>>;

const inputClass = 'mt-1.5 w-full rounded-xl border border-[#D9C8B9] bg-white px-3 py-2.5 text-sm text-[#493B38] outline-none transition focus:border-[#A65D6A] focus:ring-2 focus:ring-[#A65D6A]/15 disabled:bg-[#F8F3EE]';

function imageOrEmpty(value: string | null | undefined) {
  return value ?? '';
}

function ProfileImage({ src, name }: { src: string | null | undefined; name: string }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  if (src && !failed) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={`${name}'s profile`} onError={() => setFailed(true)} className="size-24 rounded-full border-4 border-white object-cover shadow-sm sm:size-28" />;
  }
  return <div aria-label="No profile picture" className="flex size-24 items-center justify-center rounded-full border-4 border-white bg-[#F3E9DC] text-[#854653] shadow-sm sm:size-28"><UserRound className="size-10" strokeWidth={1.4}/></div>;
}

function Field({ label, value, editing, onChange, type = 'text', multiline = false, help }: {
  label: string; value: string; editing: boolean; onChange?: (value: string) => void;
  type?: string; multiline?: boolean; help?: string;
}) {
  return <label className="block min-w-0 text-sm font-medium text-[#493B38]">{label}
    {editing ? (multiline ? <textarea rows={4} value={value} onChange={(event) => onChange?.(event.target.value)} className={inputClass}/> : <input type={type} value={value} onChange={(event) => onChange?.(event.target.value)} className={inputClass}/>) : <span className="mt-1.5 block min-h-10 break-words rounded-xl border border-transparent bg-[#F8F3EE] px-3 py-2.5 font-normal text-[#645652]">{value || 'Not provided'}</span>}
    {help && editing && <span className="mt-1 block text-xs font-normal text-[#84746E]">{help}</span>}
  </label>;
}

export function ProfileEditor({ manager = false }: { manager?: boolean }) {
  const router = useRouter();
  const [profile, setProfile] = useState<AccountProfile | null>(null);
  const [draft, setDraft] = useState<EditableProfile | null>(null);
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [profileImageFile, setProfileImageFile] = useState<File | null>(null);
  const [profileImagePreview, setProfileImagePreview] = useState<string | null>(null);

  useEffect(() => {
    if (!profileImageFile) { setProfileImagePreview(null); return; }
    const preview = URL.createObjectURL(profileImageFile);
    setProfileImagePreview(preview);
    return () => URL.revokeObjectURL(preview);
  }, [profileImageFile]);

  const load = useCallback(async () => {
    setLoading(true); setLoadError('');
    try {
      const result = await getMyProfile();
      setProfile(result);
      setDraft({
        name: result.name, image: imageOrEmpty(result.image), phone: result.phone ?? '', address: result.address ?? '',
        ...(manager ? {
          businessName: result.businessName ?? '', businessDescription: result.businessDescription ?? '',
          businessPhone: result.businessPhone ?? '', businessAddress: result.businessAddress ?? '',
          businessImage: imageOrEmpty(result.businessImage),
        } : {}),
      });
    } catch {
      setLoadError('We could not load your profile. Please check your connection and try again.');
    } finally { setLoading(false); }
  }, [manager]);

  useEffect(() => { void load(); }, [load]);

  function set<K extends keyof EditableProfile>(key: K, value: EditableProfile[K]) {
    setDraft((current) => current ? { ...current, [key]: value } : current);
  }

  function cancel() {
    if (!profile) return;
    setDraft({
      name: profile.name, image: imageOrEmpty(profile.image), phone: profile.phone ?? '', address: profile.address ?? '',
      ...(manager ? {
        businessName: profile.businessName ?? '', businessDescription: profile.businessDescription ?? '',
        businessPhone: profile.businessPhone ?? '', businessAddress: profile.businessAddress ?? '',
        businessImage: imageOrEmpty(profile.businessImage),
      } : {}),
    });
    setEditing(false);
    setProfileImageFile(null);
  }

  function chooseProfileImage(file: File | undefined) {
    if (!file) return;
    if (!PROFILE_IMAGE_ACCEPT.split(',').includes(file.type)) { toast.error('Choose a JPEG, PNG, WebP, or AVIF image.'); return; }
    if (file.size === 0 || file.size > PROFILE_IMAGE_MAX_BYTES) { toast.error('Choose an image smaller than 5 MB.'); return; }
    setProfileImageFile(file);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft || !profile) return;
    if (draft.name.trim().length < 2) { toast.error('Name must contain at least 2 characters.'); return; }
    setSaving(true);
    try {
      const uploadedImage = profileImageFile ? await uploadMyProfileImage(profileImageFile) : null;
      if (uploadedImage) await authClient.updateUser({ image: uploadedImage });
      const updated = await updateMyProfile({
        ...draft,
        name: draft.name.trim(),
        image: uploadedImage ?? (draft.image?.trim() || null),
        phone: draft.phone?.trim() || '',
        address: draft.address?.trim() || '',
        ...(manager ? {
          businessImage: draft.businessImage?.trim() || null,
          businessName: draft.businessName?.trim() || '',
          businessPhone: draft.businessPhone?.trim() || '',
          businessAddress: draft.businessAddress?.trim() || '',
          businessDescription: draft.businessDescription?.trim() || '',
        } : {}),
      });
      await authClient.updateUser({ name: updated.name, image: updated.image ?? '' });
      setProfile(updated);
      setDraft({
        name: updated.name, image: imageOrEmpty(updated.image), phone: updated.phone ?? '', address: updated.address ?? '',
        ...(manager ? {
          businessName: updated.businessName ?? '', businessDescription: updated.businessDescription ?? '',
          businessPhone: updated.businessPhone ?? '', businessAddress: updated.businessAddress ?? '',
          businessImage: imageOrEmpty(updated.businessImage),
        } : {}),
      });
      setEditing(false);
      setProfileImageFile(null);
      toast.success('Profile updated successfully.');
      router.refresh();
    } catch (error) {
      const message = (error as { response?: { data?: { error?: { message?: string } } } }).response?.data?.error?.message;
      toast.error(message || 'Unable to save your profile. Please try again.');
    } finally { setSaving(false); }
  }

  if (loading) return <main className="mx-auto flex min-h-[55vh] max-w-5xl items-center justify-center px-4"><LoaderCircle className="size-7 animate-spin text-[#854653]"/><span className="sr-only">Loading your profile</span></main>;
  if (loadError || !profile || !draft) return <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6"><section className="rounded-3xl border border-[#E8D8C6] bg-white p-8 text-center"><p role="alert" className="text-sm text-[#854653]">{loadError || 'Profile unavailable.'}</p><button type="button" onClick={() => void load()} className="mt-4 rounded-xl bg-[#854653] px-5 py-2.5 text-sm font-semibold text-white">Try again</button></section></main>;

  const joined = profile.createdAt ? new Date(profile.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }) : '—';
  return <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-8 sm:py-10">
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#A65D6A]">{profile.role === 'ADMIN' ? 'Admin' : manager ? 'Catering Manager' : 'Customer'} dashboard</p><h1 className="mt-2 text-3xl font-semibold tracking-tight text-[#493B38]">My Profile</h1><p className="mt-2 text-sm text-[#766762]">View and update your personal information.</p></div>
      {!editing ? <button type="button" onClick={() => setEditing(true)} className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#854653] px-4 text-sm font-semibold text-white transition hover:bg-[#6F3944]"><Pencil size={16}/>Edit Profile</button> : null}</div>
    <form onSubmit={save} className="space-y-6">
      <section className="overflow-hidden rounded-3xl border border-[#E8D8C6] bg-white shadow-sm">
        <div className="bg-gradient-to-r from-[#F3E9DC] to-[#FAF7F3] px-5 py-6 sm:px-8"><div className="flex flex-wrap items-center gap-5"><ProfileImage src={editing ? (profileImagePreview || draft.image || null) : profile.image} name={profile.name}/><div className="min-w-0 flex-1"><h2 className="break-words text-xl font-semibold text-[#493B38]">{profile.name}</h2><p className="mt-1 break-all text-sm text-[#766762]">{profile.email}</p>{editing && <label className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#D9C8B9] bg-white px-3 py-2 text-xs font-medium text-[#854653]"><Camera size={15}/><span>{profileImageFile ? 'Choose a different image' : 'Upload profile picture'}</span><input aria-label="Upload profile picture" type="file" accept={PROFILE_IMAGE_ACCEPT} onChange={(event) => chooseProfileImage(event.target.files?.[0])} className="sr-only"/></label>}{editing && <p className="mt-1 text-xs text-[#84746E]">JPEG, PNG, WebP or AVIF · up to 5 MB{profileImageFile ? ` · ${profileImageFile.name}` : ''}</p>}</div></div></div>
        <div className="p-5 sm:p-8"><h2 className="mb-4 text-lg font-semibold text-[#493B38]">Personal Profile</h2><div className="grid gap-4 sm:grid-cols-2"><Field label="Full name" value={draft.name} editing={editing} onChange={(value) => set('name', value)}/><Field label="Email address" value={profile.email} editing={false}/><Field label="Contact number" value={draft.phone ?? ''} editing={editing} onChange={(value) => set('phone', value)} type="tel"/><Field label="Address" value={draft.address ?? ''} editing={editing} onChange={(value) => set('address', value)}/></div></div>
      </section>

      {manager && (
        <section className="rounded-3xl border border-[#E8D8C6] bg-white p-5 shadow-sm sm:p-8">
          <h2 className="text-lg font-semibold text-[#493B38]">Business Information</h2>
          <p className="mt-1 text-sm text-[#766762]">Information customers use to learn about and contact your catering business.</p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <Field label="Business name" value={draft.businessName ?? ''} editing={editing} onChange={(value) => set('businessName', value)} />
            <Field label="Business contact number" value={draft.businessPhone ?? ''} editing={editing} onChange={(value) => set('businessPhone', value)} type="tel" />
            <div className="sm:col-span-2"><Field label="Business address" value={draft.businessAddress ?? ''} editing={editing} onChange={(value) => set('businessAddress', value)} /></div>
            <div className="sm:col-span-2"><Field label="Business description" value={draft.businessDescription ?? ''} editing={editing} onChange={(value) => set('businessDescription', value)} multiline /></div>
            <div className="sm:col-span-2">
              <Field label="Business image URL" value={draft.businessImage ?? ''} editing={editing} onChange={(value) => set('businessImage', value)} type="url" help="Use a publicly accessible image URL." />
              {draft.businessImage ? (
                <div className="mt-3 overflow-hidden rounded-2xl border border-[#E8D8C6] bg-[#F8F3EE]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={draft.businessImage} alt={`${draft.businessName || 'Business'} image`} className="max-h-56 w-full object-cover" onError={(event) => { event.currentTarget.style.display = 'none'; }} />
                </div>
              ) : null}
            </div>
          </div>
        </section>
      )}

      <section className="rounded-3xl border border-[#E8D8C6] bg-white p-5 shadow-sm sm:p-8"><h2 className="text-lg font-semibold text-[#493B38]">Basic Account Information</h2><div className="mt-4 grid gap-4 sm:grid-cols-2"><Field label="Account type" value={profile.role === 'MANAGER' ? 'Catering Manager' : profile.role === 'ADMIN' ? 'Admin' : 'Customer'} editing={false}/><Field label="Email verification" value={profile.emailVerified ? 'Verified' : 'Not verified'} editing={false}/><Field label="Member since" value={joined} editing={false}/></div><p className="mt-4 text-xs leading-5 text-[#84746E]">Email address and account role are managed securely and can’t be changed from this page.</p></section>

      {editing && <div className="sticky bottom-3 z-10 flex flex-wrap justify-end gap-3 rounded-2xl border border-[#E8D8C6] bg-white/95 p-3 shadow-lg backdrop-blur"><button type="button" onClick={cancel} disabled={saving} className="inline-flex h-11 items-center gap-2 rounded-xl border border-[#D9C8B9] px-4 text-sm font-semibold text-[#493B38] disabled:opacity-60"><X size={16}/>Cancel</button><button type="submit" disabled={saving} className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#854653] px-5 text-sm font-semibold text-white disabled:cursor-wait disabled:opacity-60">{saving ? <LoaderCircle size={16} className="animate-spin"/> : <Save size={16}/>}Save Changes</button></div>}
    </form>
  </main>;
}
