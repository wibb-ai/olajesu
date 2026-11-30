# Getting Google Business Profile API access

Google has to approve access before the Admin dashboard can manage your profile. Their review takes up to 14 days, so start now. Use the Google account that owns or manages the OlaJesu profile throughout.

Google's own guide: https://developers.google.com/my-business/content/prereqs

## 1. Check the profile

- [ ] At https://business.google.com, the OlaJesu profile shows as **Verified**.
- [ ] It has been verified for **at least 60 days**. If it hasn't been that long yet, apply on the first day it has.
- [ ] Its **Website** field is set to the OlaJesu website.

## 2. Make a Google Cloud project

- [ ] At https://console.cloud.google.com, create a project named **OlaJesu Admin**.
- [ ] On the project's **Dashboard**, copy its **Project number**, which you'll need in step 3.

## 3. Ask Google for access

- [ ] Open the access request form linked from Google's guide above (choose **Application for Basic API Access**).
- [ ] Fill in: the company name, the website, the project number from step 2, and the email of the account that manages the profile.
- [ ] Reason: "Managing our own single Business Profile from our website's admin: replying to reviews, posting our weekly menu, keeping opening hours up to date, and viewing profile performance."
- [ ] Submit.

## 4. Wait for approval

- [ ] Google emails you when it's decided.
- [ ] To double-check: in the Cloud project, go to **APIs & Services > Library** and search for **My Business Account Management API**. Its quota on the **Quotas** tab will show **0** while waiting and a positive number once approved.

## 5. Then tell Claude

Once you're approved, Claude builds the connection. You'll then create a sign-in key for the site in the Cloud project (Claude walks you through it) and add its two values in Vercel yourself. Claude never handles your Google password or those values.

Decided so far for the build: replying to reviews with an email to the Kitchen inbox for each new one, posting the weekly menu, syncing opening hours and closed dates, and profile performance numbers, all for the Master admin only, connected with a **Connect Google** button in Settings. Showing reviews on the website is left for later.
