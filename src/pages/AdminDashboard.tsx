import React, { useEffect, useState } from "react";
import { useOrganization } from "@clerk/clerk-react";
import "./AdminDashboard.css";

type Member = {
    id: string;
    role: string;
    publicUserData?: {
        userId?: string;
        firstName?: string;
        lastName?: string;
        identifier?: string;
    };
};

const AdminDashboard: React.FC = () => {
    const { organization, membership, isLoaded } = useOrganization();
    const admin = membership?.role === "org:admin";
    const [members, setMembers] = useState<Member[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchMembers = async () => {
            if (!organization) {
                setError("No organization found");
                setLoading(false);
                return;
            }

            try {
                const result = await organization.getMemberships();
                const memberships = Array.isArray(result) ? result : result.data;
                // Filter for members with role org:guest
                const guestMembers = memberships.filter(
                    (member) => member.role === "org:guest"
                ) as Member[];
                setMembers(guestMembers);
            } catch {
                setError("Failed to fetch pending requests");
            } finally {
                setLoading(false);
            }
        };

        if (admin && organization) fetchMembers();
    }, [admin, organization]);

    if (!isLoaded) return <p>Checking membership…</p>;
    if (!admin) return <p>This page is for troop administrators. <a href="/chat">Return to chat</a></p>;

    const handleRequest = async (memberId: string, approved: boolean) => {
        if (!organization) return;

        try {
            // Get all memberships and find the specific one
            const result = await organization.getMemberships();
            const memberships = Array.isArray(result) ? result : result.data;
            const membership = memberships.find((m) => m.id === memberId && m.role === "org:guest");

            if (!membership?.publicUserData?.userId) {
                console.error("Could not find membership or user ID");
                return;
            }

            const userId = membership.publicUserData.userId;

            if (approved) {
                await organization.updateMember({ userId, role: "org:member" });
            } else {
                await organization.removeMember(userId);
            }

            // Remove the member from the list
            setMembers(members.filter((member) => member.id !== memberId));
        } catch {
            setError("Failed to process request");
        }
    };

    return (
        <div className="admin-dashboard">
            <h1>Pending Join Requests</h1>

            {error && <div className="error-message">{error}</div>}

            {loading ? (
                <p>Loading pending requests...</p>
            ) : members.length === 0 ? (
                <p>No pending requests</p>
            ) : (
                <div className="request-list">
                    {members.map((member) => (
                        <div key={member.id} className="request-card">
                            <div className="request-info">
                                <h2>
                                    {member.publicUserData?.firstName}{" "}
                                    {member.publicUserData?.lastName}
                                </h2>
                                <p className="email">
                                    {member.publicUserData?.identifier}
                                </p>
                            </div>
                            <div className="request-actions">
                                <button
                                    className="accept-button"
                                    onClick={() =>
                                        handleRequest(member.id, true)
                                    }
                                >
                                    Accept
                                </button>
                                <button
                                    className="deny-button"
                                    onClick={() =>
                                        handleRequest(member.id, false)
                                    }
                                >
                                    Deny
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default AdminDashboard;
