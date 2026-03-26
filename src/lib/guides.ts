
export const GUIDE_CONTENT = {
    judge: `
Judge's Walkthrough Video: https://vimeo.com/1127694099/2d0c355fdc?share=copy&fl=sv&fe=ci

Instructions for Judges

App Access
https://pitch.mustcharities.org

Welcome Screen
- How to Judge (criteria and rubric)

Create Account
- Click Login / Register Button
- Toggle to Register
- Fill out form
- Choose password
- Select Judge from Role Dropdown
- Select the Nonprofit you’re coaching for
- Click Create Account
- You will immediately be taken to the Scorecard

Scoring Presentations
- Note the options to toggle the Criteria or Rubric if you need a reminder at any point
- Toggle the NP (note: alphabetical arrangement, but will be randomized for presentations and will appear on the scorecard in correct order)
- Click or slide the toggle bar to your desired score (note the help text)
- Add notes (while not required by the app, these are REQUIRED for us during the workshops - this is how the teams will get better!)
- Click Save Progress
- Repeat for each nonprofit

Submitting Your Scorecard
- Note that you can go back and make an adjustment if you made a mistake on any of the nonprofits, just make sure to save again - each card saves separately
- Once you’ve scored all of the nonprofits (aside from the NP you are coaching), you will scroll to the bottom of the page
- Click the button to Finalize and Submit Scores
- There’s no “undo” on this action, so please be sure you’re ready to submit

Other Notes
- You can change your information from your Account page (click your avatar - top right)
- This will allow you to update your email, PW and display name
- There is a Forgot Password link on the login page - link will be emailed to you - check spam
`,
    admin: `The Admin Dashboard provides full control over the scoring event. Use the navigation on the left to jump to any section.

- **Results**: View a real-time leaderboard of nonprofits, ranked by their average score from all submitted judges. Click on any nonprofit to see a detailed score breakdown.

- **Access Window**: Control when nonprofit users can log in to view their feedback. You can set a specific start and end date and time. If no dates are set, access is open.

- **Display Settings**:
    - **Nonprofit Order**: Choose how nonprofits are displayed for judges. "Alphabetical" sorts them by name. "Manual" allows you to set a custom order using the up/down arrows in the "Nonprofit Management" section.
    - **Hide Scores on Feedback Page**: Turn this on to hide the numerical scores from the feedback page that nonprofit users see. They will still see all written notes.

- **Nonprofit Management**:
    - Add new nonprofits to the scorecard.
    - Edit a nonprofit's name, description, or logo.
    - Delete a nonprofit. This will also remove all associated scores from every judge's scorecard.
    - If "Manual Order" is active, use the up and down arrows to change the display order.

- **User Management**:
    - View all registered users and filter them by role.
    - Change a user's role (e.g., promote a Judge to an Admin).
    - Associate a "Nonprofit" user with their specific organization so they can see the correct feedback.
    - Delete a user from the application database. Note: This does not delete their Firebase Authentication record, but it does remove their scorecard data.

- **Judge Scorecards**:
    - View a detailed breakdown of each judge's individual scorecard.
    - Lock or Unlock a scorecard. If a judge needs to make changes after submitting, you can unlock their scorecard here.
    - Edit a judge's scores or notes directly on their behalf.
    - Delete a judge's entire scorecard if necessary.

- **Danger Zone**:
    - **Reset All Scores**: This is a high-risk action that will permanently erase all scores and notes for every judge and set all scorecards to "unlocked." This is useful for starting a new scoring cycle. You must type "RESET" to confirm this action.
`,
    nonprofit: `
Nonprofit's Walkthrough Video: https://vimeo.com/1127695510/9f1fdbb3c5?share=copy&fl=sv&fe=ci

Instructions for Nonprofits

App Access
https://pitch.mustcharities.org

Create Account
- Nonprofits will be able to collect their feedback starting immediately after Session 3 once all judges have submitted their scores.
- Click the "Login / Register" button.
- Toggle to the "Register" tab.
- Fill out the form.
- Choose a password.
- Select "Nonprofit" from the Role Dropdown.
- Select your Nonprofit.
- Click "Create Account".
- You will immediately be taken to the Feedback screen.

Feedback
- Scorecards will be shown for each judge who has submitted scores.
- Each category and total will be displayed, along with the notes from each judge.
- You will have access to this screen between sessions 3 & 4.
- You can download your feedback here.
- After session 4, notes will be distributed electronically to each nonprofit.
- Use the "AI Summary" feature to get a distilled version of all notes from the judges.

Other Notes
- You can change your information from your Account page by clicking your avatar in the top right.
- This will allow you to update your email, password, and display name.
- A "Forgot Password" link is available on the login page. A link will be emailed to you (check your spam folder).
`,
};
