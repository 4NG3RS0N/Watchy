import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Seo } from '../components/Seo';
import { PlayerFrame } from '../components/PlayerFrame';
import { ErrorState, LoadingBlock, Spinner } from '../components/States';
import { CheckIcon, ExternalLinkIcon, PlayIcon, UserIcon } from '../components/icons';
import { api, ApiError } from '../lib/api';
import type { WatchParty } from '../lib/api';
import { buildPlayerUrl, defaultPlayerOptions } from '../lib/player';
import { detailPath, img } from '../lib/tmdb';
import { initials } from '../lib/utils';

function personLabel(username: string) {
  return username && username.length > 0 ? username : 'Watchy member';
}

function Avatar({ username, avatar, size = 'h-9 w-9' }: { username: string; avatar: string; size?: string }) {
  return (
    <span
      className={`${size} flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/15 bg-surface2 text-[11px] font-bold text-zinc-300`}
      title={personLabel(username)}
    >
      {avatar ? <img src={avatar} alt="" className="h-full w-full object-cover" /> : initials(username || 'W')}
    </span>
  );
}

export function PartyPage() {
  const { code = '' } = useParams();
  const queryClient = useQueryClient();
  const normalisedCode = code.trim().toUpperCase();
  const queryKey = ['party', normalisedCode];

  const [copied, setCopied] = useState(false);

  const partyQuery = useQuery({
    queryKey,
    queryFn: () => api.party(normalisedCode),
    retry: false,
    refetchOnWindowFocus: false,
  });

  const applyParty = (party: WatchParty) => {
    queryClient.setQueryData(queryKey, { party });
  };

  const join = useMutation({ mutationFn: () => api.joinParty(normalisedCode), onSuccess: (data) => applyParty(data.party) });
  const leave = useMutation({ mutationFn: () => api.leaveParty(normalisedCode), onSuccess: (data) => applyParty(data.party) });
  const end = useMutation({
    mutationFn: () => api.endParty(normalisedCode),
    onSuccess: () => void partyQuery.refetch(),
  });

  const party = partyQuery.data?.party;

  useEffect(() => {
    setCopied(false);
  }, [party?.code]);

  if (partyQuery.isLoading) {
    return (
      <div className="container-px pt-28">
        <LoadingBlock label="Opening watch party" />
      </div>
    );
  }

  if (partyQuery.isError || !party) {
    const error = partyQuery.error as ApiError | null;
    return (
      <div className="container-px pt-28">
        <Seo title="Watch party" path={`/party/${normalisedCode}`} noindex />
        <div className="mx-auto max-w-xl">
          <ErrorState
            title={error?.code === 'PARTY_NOT_FOUND' ? 'Party not found' : 'Could not open this party'}
            message={error?.message ?? 'This invite may have expired. Ask the host for a new link.'}
          />
          <div className="mt-6 flex justify-center gap-3">
            <Link to="/" className="btn-secondary">
              Back home
            </Link>
            <Link to="/browse/movie" className="btn-primary">
              Browse movies
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const isMovie = party.mediaType === 'movie';
  const season = party.season ?? 1;
  const episode = party.episode ?? 1;
  const target = isMovie
    ? ({ type: 'movie', id: party.tmdbId } as const)
    : ({ type: 'tv', id: party.tmdbId, season, episode } as const);
  const playerUrl = buildPlayerUrl(target, defaultPlayerOptions(target));
  const poster = img(party.posterPath, 'w342');
  const inviteUrl = `${window.location.origin}/party/${party.code}`;
  const ended = party.status === 'ended';
  const busy = join.isPending || leave.isPending || end.isPending;

  const copyInvite = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="container-px pt-24 pb-16 sm:pt-28">
      <Seo title={`Watch party · ${party.title}`} path={`/party/${party.code}`} noindex />

      <div className="flex flex-wrap items-center gap-3">
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-accent">Watch party</p>
        <span className="rounded-full border border-white/15 bg-white/[0.04] px-2.5 py-1 font-mono text-[11px] font-bold tracking-[0.18em] text-zinc-300">
          {party.code}
        </span>
        {ended ? (
          <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-zinc-400">
            Ended
          </span>
        ) : (
          <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-emerald-400">
            Open
          </span>
        )}
      </div>

      <div className="mt-4 flex flex-col gap-6 sm:flex-row">
        {poster ? (
          <div className="w-24 shrink-0 overflow-hidden rounded-xl border border-white/10 shadow-card sm:w-28">
            <img src={poster} alt={`${party.title} poster`} className="aspect-[2/3] w-full object-cover" />
          </div>
        ) : null}

        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-black tracking-tight text-white sm:text-3xl">{party.title}</h1>
          <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-zinc-400">
            <span className="rounded-md border border-white/15 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide">
              {isMovie ? 'Movie' : 'Show'}
            </span>
            {party.year ? <span>{party.year}</span> : null}
            {!isMovie ? (
              <>
                <span aria-hidden="true">·</span>
                <span>
                  S{season} E{episode}
                </span>
              </>
            ) : null}
            {party.host ? (
              <>
                <span aria-hidden="true">·</span>
                <span>
                  Hosted by <span className="font-semibold text-zinc-200">{party.host.username}</span>
                </span>
              </>
            ) : null}
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            {party.participants.map((person) => (
              <span
                key={person.id}
                className="flex items-center gap-2 rounded-full border border-white/10 bg-surface px-2.5 py-1 text-xs text-zinc-300"
              >
                <Avatar username={person.username} avatar={person.avatar} size="h-6 w-6" />
                {person.username}
              </span>
            ))}
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            <button type="button" onClick={copyInvite} className="btn-secondary px-4 py-2.5 text-sm">
              {copied ? <CheckIcon className="h-4 w-4" /> : <UserIcon className="h-4 w-4" />}
              {copied ? 'Invite link copied' : 'Copy invite link'}
            </button>
            <Link to={detailPath(party.mediaType, party.tmdbId)} className="btn-ghost px-3 py-2.5 text-sm">
              <ExternalLinkIcon className="h-4 w-4" />
              Title page
            </Link>
            {party.isHost && !ended ? (
              <button
                type="button"
                onClick={() => end.mutate()}
                disabled={busy}
                className="btn-ghost px-3 py-2.5 text-sm text-accent-soft hover:text-white"
              >
                End party
              </button>
            ) : null}
            {!party.isHost && party.isMember && !ended ? (
              <button
                type="button"
                onClick={() => leave.mutate()}
                disabled={busy}
                className="btn-ghost px-3 py-2.5 text-sm"
              >
                Leave party
              </button>
            ) : null}
          </div>
        </div>
      </div>

      {ended ? (
        <div className="mt-8 rounded-2xl border border-white/10 bg-surface p-6">
          <h2 className="text-lg font-bold text-white">This party has ended</h2>
          <p className="mt-1.5 text-sm text-zinc-400">
            The host closed the room, so playback is no longer shared. You can still open the title and watch it on your
            own.
          </p>
          <Link to={detailPath(party.mediaType, party.tmdbId)} className="btn-primary mt-4">
            <PlayIcon className="h-4 w-4" />
            Watch on your own
          </Link>
        </div>
      ) : !party.isMember ? (
        <div className="mt-8 rounded-2xl border border-white/10 bg-surface p-6">
          <h2 className="text-lg font-bold text-white">Join this watch party</h2>
          <p className="mt-1.5 text-sm text-zinc-400">
            You are signed in as a Watchy member. Join to watch {party.title}
            {isMovie ? '' : ` with the room at S${season} E${episode}`}.
          </p>
          {join.isError ? (
            <p role="alert" className="mt-3 text-sm text-accent-soft">
              {(join.error as Error).message}
            </p>
          ) : null}
          <button type="button" onClick={() => join.mutate()} disabled={busy} className="btn-primary mt-4">
            {join.isPending ? <Spinner className="h-4 w-4" /> : <PlayIcon className="h-4 w-4" />}
            Join party
          </button>
        </div>
      ) : (
        <div className="mt-8">
          <PlayerFrame src={playerUrl} title={party.title} />
          <p className="mt-3 text-xs text-zinc-500">
            Everyone in this party can open the same {isMovie ? 'movie' : 'episode'}. Playback controls stay with each
            viewer, and progress is saved to your own library.
          </p>
        </div>
      )}

    </div>
  );
}
