import { TourStep } from "./onboarding-tour";

export const dashboardTour = (firstName: string): TourStep[] => [
  {
    title: `Welcome, ${firstName}`,
    body: (
      <>
        <p>This is where the Youth Fellowship runs camp registration. Here&apos;s a one-minute tour.</p>
        <p>You can replay it any time from the Guide button at the top.</p>
      </>
    ),
  },
  {
    target: '[data-tour="live"]',
    title: "What's live right now",
    body: (
      <>
        <p>The form people can register on today, and how many have signed up so far.</p>
        <p>Only one form is live at a time. If nothing is live, registration is closed on the public site.</p>
      </>
    ),
  },
  {
    target: '[data-tour="form-row"]',
    title: "One form per camp year",
    body: (
      <>
        <p>
          Each form is a <strong>draft</strong> (only execs can see it), <strong>published</strong> (taking
          registrations) or <strong>closed</strong> (hidden, but its registrations are kept).
        </p>
        <p>
          Publish, Close and Reopen are here. Publishing a new year automatically closes last year&apos;s form, and
          every action asks you to confirm first.
        </p>
      </>
    ),
  },
  {
    target: '[data-tour="edit"]',
    title: "Change the questions",
    body: (
      <p>
        Edit opens the form builder: reword questions, reorder them by dragging, add new ones, and preview the form
        before anyone sees it.
      </p>
    ),
  },
  {
    target: '[data-tour="new-form"]',
    title: "Getting ready for next camp",
    body: (
      <p>
        Create next year&apos;s form as a draft. The quickest way is to copy last year&apos;s and update the dates.
        Nobody sees it until you publish it.
      </p>
    ),
  },
  {
    target: '[data-tour="guide"]',
    title: "That's it",
    body: <p>If you forget anything, this button replays the guide for whichever page you&apos;re on.</p>,
  },
];

export const editorTour = (isLive: boolean): TourStep[] => [
  {
    target: '[data-tour="editor-toolbar"]',
    title: "Your changes, and saving",
    body: (
      <>
        <p>Edits aren&apos;t saved until you press Save. The dot shows when you have unsaved changes.</p>
        <p>
          If someone else saves this form while you&apos;re editing, you&apos;ll be told before anything is overwritten.
          {isLive ? " This form is live, so saving updates the public form straight away." : ""}
        </p>
      </>
    ),
  },
  {
    target: '[data-tour="preview"]',
    title: "See it as registrants will",
    body: (
      <p>
        Preview shows the form exactly as people will see it, on a phone, tablet or computer, including unsaved changes.
        Answers you type there are never sent.
      </p>
    ),
  },
  {
    target: '[data-tour="form-details"]',
    title: "Title, description and prospectus",
    body: (
      <p>These appear at the top of the form. The prospectus link is also sent in the confirmation SMS and email.</p>
    ),
  },
  {
    target: '[data-tour="section"]',
    title: "Sections are the steps",
    body: (
      <p>
        Each section is one step of the form. Drag the handle on the left to reorder sections, and use Add question at
        the bottom of a section to add to it.
      </p>
    ),
  },
  {
    target: '[data-tour="question"]',
    title: "Editing a question",
    body: (
      <>
        <p>
          Click a question to change its wording, answer type, options or whether it&apos;s required. Drag to reorder.
        </p>
        <p>
          <strong>Core</strong> questions (name, gender, date of birth, phone, email) can&apos;t be removed:
          registration needs them. Once people have registered, questions they&apos;ve <strong>answered</strong>{" "}
          can&apos;t be removed or change type either, so their answers stay valid.
        </p>
      </>
    ),
  },
];
