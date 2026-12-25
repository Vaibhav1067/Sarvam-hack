"use client";

/** The family's video wishes, and a way to make one. */
import Link from "next/link";
import { useCallback, useRef } from "react";
import { checkWish, deleteWish, getFamily, listWishes } from "@/lib/api";
import type { Wish } from "@/lib/contract";
import { memberColours } from "@/lib/ui/circles";
import { keyButton, textLink } from "@/lib/ui/styles";
import { usePoll } from "@/lib/ui/usePoll";
import { useResource } from "@/lib/ui/useResource";
import { FamilyProblem } from "../FamilyProblem";
import { Loading } from "../Loading";
import { Notice } from "../Notice";
import { keepLinks } from "./keepLinks";
import { MakeWish } from "./MakeWish";
import { WishCard } from "./WishCard";

export function WishesScreen() {
  const family = useResource(getFamily);
  const shown = useRef<Wish[]>([]);
  const wishes = useResource(async () => {
    const answer = await listWishes();
    shown.current = keepLinks(shown.current, answer.wishes);
    return { ...answer, wishes: shown.current };
  });
  const checking = useRef(false);
  const renewed = useRef(new Set<string>());

  const list = wishes.data?.wishes ?? [];
  const waiting = list.filter((wish) => wish.status === "uploaded" || wish.status === "dubbing");
  const ids = waiting.map((wish) => wish.id).join();
  const { reload } = wishes;

  /** Each check moves a dub along on the server, then the list is read again. */
  const check = useCallback(async () => {
    if (checking.current) return;
    checking.current = true;
    // A check that fails is simply made again the next time round.
    await Promise.allSettled(ids.split(",").map((id) => checkWish(id)));
    checking.current = false;
    reload();
  }, [ids, reload]);
  usePoll(waiting.length > 0, check);

  /** Signed links expire. Each wish asks for a fresh one once. */
  function renew(id: string) {
    if (renewed.current.has(id)) return;
    renewed.current.add(id);
    shown.current = shown.current.filter((wish) => wish.id !== id);
    reload();
  }

  async function remove(id: string) {
    const answer = await deleteWish(id);
    shown.current = keepLinks(shown.current, answer.wishes);
    wishes.set({ ...answer, wishes: shown.current });
  }

  if (!family.data) {
    return family.error ? (
      <FamilyProblem error={family.error} retry={family.reload} />
    ) : (
      <Loading>Opening your family&apos;s wishes</Loading>
    );
  }

  const { me, family: home } = family.data;
  const colours = memberColours(home.members);

  return (
    <div className="space-y-8">
      <div>
        <h1>Video wishes</h1>
        <p className="mt-2 text-ink-soft">
          Send a short video, such as a New Year wish. Your family can watch it in their own language.
        </p>
      </div>

      {wishes.data?.enabled ? (
        <MakeWish
          colour={colours.get(me.id) ?? "bg-pink"}
          isDubbed={home.members.some((member) => member.language !== me.language)}
          onSent={reload}
        />
      ) : null}
      {wishes.data && !wishes.data.enabled ? (
        <Notice
          title="New video wishes are switched off"
          action={
            <Link href="/record" className={keyButton}>
              Record a voice note
            </Link>
          }
        >
          Dubbing a video costs a lot, so it is off for now. A voice note still reaches everyone in their own language.
        </Notice>
      ) : null}

      {wishes.error ? (
        <Notice
          tone="problem"
          action={
            <button type="button" className={keyButton} onClick={reload}>
              Try again
            </button>
          }
        >
          {wishes.error.message}
        </Notice>
      ) : null}
      {wishes.loading && !wishes.data ? <Loading>Looking for wishes</Loading> : null}
      {wishes.data?.enabled && list.length === 0 ? <p>No wishes yet. Yours can be the first.</p> : null}

      <ul className="space-y-12">
        {list.map((wish) => {
          const maker = home.members.find((member) => member.id === wish.memberId);
          if (!maker) return null;
          return (
            <WishCard
              key={wish.id}
              wish={wish}
              maker={maker}
              listener={me.language}
              colour={colours.get(maker.id) ?? "bg-pink"}
              isMine={maker.id === me.id}
              onDelete={() => remove(wish.id)}
              onBroken={() => renew(wish.id)}
            />
          );
        })}
      </ul>

      <Link href="/room" className={textLink}>
        Back to the family
      </Link>
    </div>
  );
}
