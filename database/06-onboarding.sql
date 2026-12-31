-- SPDX-License-Identifier: MIT
-- LOCAL. AI Suite: vendor onboarding workflow tables + sample cases.
-- Run after 01-05 (SSMS, connected to localhost\SQLEXPRESS). The app user already has
-- db_datareader/db_datawriter, so no new permissions are needed.
USE VendorIQ;
GO

CREATE TABLE OnboardingCases (
    CaseId              INT IDENTITY(1,1) PRIMARY KEY,
    VendorName          NVARCHAR(200) NOT NULL,
    Category            NVARCHAR(100) NOT NULL,
    AnnualValueCAD      DECIMAL(12,2) NOT NULL CHECK (AnnualValueCAD >= 0),
    IsStaffing          BIT NOT NULL DEFAULT 0,
    HandlesPersonalData BIT NOT NULL DEFAULT 0,
    OutsideCanada       BIT NOT NULL DEFAULT 0,
    RiskTier            NVARCHAR(10) NOT NULL CHECK (RiskTier IN ('Low','Medium','High')),
    Status              NVARCHAR(20) NOT NULL DEFAULT 'In Progress'
                        CHECK (Status IN ('In Progress','Approved','Rejected')),
    AiSummary           NVARCHAR(1000) NULL,
    AiQuestions         NVARCHAR(2000) NULL,   -- JSON array written by the AI service
    CreatedBy           NVARCHAR(200) NOT NULL,
    CreatedAt           DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);

CREATE TABLE OnboardingSteps (
    StepId      INT IDENTITY(1,1) PRIMARY KEY,
    CaseId      INT NOT NULL FOREIGN KEY REFERENCES OnboardingCases(CaseId),
    Seq         INT NOT NULL,
    StepKey     NVARCHAR(60)  NOT NULL,
    Team        NVARCHAR(20)  NOT NULL CHECK (Team IN ('Procurement','Risk','Legal','HR','Approver')),
    Label       NVARCHAR(200) NOT NULL,
    Reason      NVARCHAR(300) NULL,
    Status      NVARCHAR(10)  NOT NULL DEFAULT 'Pending' CHECK (Status IN ('Pending','Done','Rejected')),
    CompletedBy NVARCHAR(200) NULL,
    CompletedAt DATETIME2 NULL,
    Notes       NVARCHAR(500) NULL,
    CONSTRAINT UQ_OnboardingStep UNIQUE (CaseId, Seq)
);

CREATE INDEX IX_OnboardingSteps_Case ON OnboardingSteps(CaseId, Seq);
GO

-- Sample cases so the Legal and HR queues are not empty on first run
INSERT INTO OnboardingCases (VendorName, Category, AnnualValueCAD, IsStaffing, HandlesPersonalData, OutsideCanada,
                             RiskTier, AiSummary, AiQuestions, CreatedBy) VALUES
('Fabrikam Staffing', 'Staffing', 80000, 1, 1, 0, 'High',
 'Fabrikam Staffing (Staffing) is rated High risk and needs sign-off from: Procurement, Risk, Legal, HR, Approver.',
 '["Please provide your SOC 2 Type II report or equivalent.","Confirm background checks are complete for every worker you will place with us."]',
 'seed@vendoriq'),
('Litware Courier', 'Logistics', 8000, 0, 0, 0, 'Low',
 'Litware Courier (Logistics) is rated Low risk and needs sign-off from: Procurement, Risk, Approver.',
 '[]', 'seed@vendoriq');

INSERT INTO OnboardingSteps (CaseId, Seq, StepKey, Team, Label, Reason, Status, CompletedBy, CompletedAt) VALUES
(1, 1, 'procurement_intake', 'Procurement', 'Procurement intake and quotes check', 'Every new vendor', 'Done', 'seed@vendoriq', SYSUTCDATETIME()),
(1, 2, 'risk_assessment', 'Risk', 'Third-party risk assessment', 'Handles personal data: security review and SOC 2 report required', 'Done', 'seed@vendoriq', SYSUTCDATETIME()),
(1, 3, 'legal_review', 'Legal', 'Legal contract review', 'value of 25,000 CAD or more; personal data', 'Pending', NULL, NULL),
(1, 4, 'hr_contingent_worker_setup', 'HR', 'HR contingent-worker setup and background checks', 'Staffing vendor supplies workers', 'Pending', NULL, NULL),
(1, 5, 'final_approval', 'Approver', 'Final approval', 'Separation of duties: not the case creator', 'Pending', NULL, NULL),
(2, 1, 'procurement_intake', 'Procurement', 'Procurement intake and quotes check', 'Every new vendor', 'Pending', NULL, NULL),
(2, 2, 'risk_assessment', 'Risk', 'Third-party risk assessment', 'Every new vendor', 'Pending', NULL, NULL),
(2, 3, 'final_approval', 'Approver', 'Final approval', 'Separation of duties: not the case creator', 'Pending', NULL, NULL);
GO

-- Check
SELECT c.CaseId, c.VendorName, c.RiskTier, c.Status, COUNT(s.StepId) AS Steps
FROM OnboardingCases c JOIN OnboardingSteps s ON s.CaseId = c.CaseId
GROUP BY c.CaseId, c.VendorName, c.RiskTier, c.Status;
