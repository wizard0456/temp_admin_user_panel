import { useEffect, useState, useRef } from 'react';
import axios from 'axios';
import { FaAngleDoubleLeft, FaAngleDoubleRight, FaEye, FaTrashAlt, FaSearch, FaFilter, FaPhone, FaEdit } from "react-icons/fa";
import ReactPaginate from 'react-paginate';
import Modal from 'react-modal';
import { useSelector } from 'react-redux';
import { selectUser } from '../reducers/authSlice';
import { API_Endpoint } from '../utilities/constants';
import { useApiCall } from '../utilities/useApiCall';
import { toast } from 'react-toastify';
import { Slide } from 'react-toastify';
import Loading from '../components/Loading';
import ConfirmationModal from '../components/ConfirmationModal';
import ModernTable from '../components/ModernTable';

const ContactForm = () => {
    const [contacts, setContacts] = useState([]);
    const [loading, setLoading] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [filter, setFilter] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedContact, setSelectedContact] = useState(null);
    const [contactDetailsModalOpen, setContactDetailsModalOpen] = useState(false);
    const [contactDetailsLoading, setContactDetailsLoading] = useState(false);
    const [confirmationModalOpen, setConfirmationModalOpen] = useState(false);
    const [contactToDelete, setContactToDelete] = useState(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const user = useSelector(selectUser);
    const makeApiCall = useApiCall();
    const abortController = useRef(null);

    const Per_Page = 10;

    useEffect(() => {
        if (user.token) {
            makeApiCall(fetchContacts, currentPage, filter, searchQuery);
        }
    }, [currentPage, filter, searchQuery, user.token, makeApiCall]);

    const fetchContacts = async (page, filter, searchQuery) => {
        try {
            setLoading(true);
            if (abortController.current) {
                abortController.current.abort();
            }
            abortController.current = new AbortController();

            let url = `${API_Endpoint}admin/contact-form?page=${page}&per_page=${Per_Page}`;
            if (filter !== 'all') {
                url += `&status=${filter}`;
            }
            if (searchQuery) {
                url += `&search=${searchQuery}`;
            }

            const response = await axios.get(url, {
                headers: {
                    'Authorization': `Bearer ${user.token}`
                },
                signal: abortController.current.signal,
            });
            setContacts(response.data.data || []);
            setCurrentPage(response.data.current_page || 1);
            setTotalPages(response.data.last_page || 1);
            setLoading(false);
        } catch (error) {
            if (error.name !== 'AbortError') {
                console.error('Error fetching contacts:', error);
                setLoading(false);
            }
        }
    };

    const fetchContactDetails = async (contactId) => {
        try {
            setContactDetailsLoading(true);
            const response = await axios.get(`${API_Endpoint}admin/contact-form/${contactId}`, {
                headers: {
                    'Authorization': `Bearer ${user.token}`
                }
            });
            setSelectedContact(response.data);
            setContactDetailsLoading(false);
        } catch (error) {
            console.error('Error fetching contact details:', error);
            setContactDetailsLoading(false);
        }
    };

    const handlePageChange = (data) => {
        setCurrentPage(data.selected + 1);
    };

    const handleFilterChange = (newFilter) => {
        setFilter(newFilter);
        setCurrentPage(1);
    };

    const handleSearchChange = (e) => {
        setSearchQuery(e.target.value);
        setCurrentPage(1);
    };

    const openConfirmationModal = (contact) => {
        setContactToDelete(contact);
        setConfirmationModalOpen(true);
    };

    const closeConfirmationModal = () => {
        setConfirmationModalOpen(false);
        setContactToDelete(null);
    };

    const handleDeleteContact = async () => {
        if (!contactToDelete) return;

        try {
            setIsDeleting(true);
            await axios.delete(`${API_Endpoint}admin/contact-form/${contactToDelete.id}`, {
                headers: {
                    'Authorization': `Bearer ${user.token}`
                }
            });
            setIsDeleting(false);
            makeApiCall(fetchContacts, currentPage, filter);
            closeConfirmationModal();
            toast.success('Contact message deleted successfully', {
                position: "top-right",
                autoClose: 3000,
                hideProgressBar: true,
                closeOnClick: true,
                pauseOnHover: false,
                draggable: false,
                progress: undefined,
                theme: "light",
                transition: Slide,
            });
        } catch (error) {
            console.error('Error deleting contact:', error);
            setIsDeleting(false);
            toast.error('Error deleting contact message', {
                position: "top-right",
                autoClose: 3000,
                hideProgressBar: true,
                closeOnClick: true,
                pauseOnHover: false,
                draggable: false,
                progress: undefined,
                theme: "light",
                transition: Slide,
            });
        }
    };

    const openContactDetailsModal = (contact) => {
        fetchContactDetails(contact.id);
        setContactDetailsModalOpen(true);
    };

    const closeContactDetailsModal = () => {
        setContactDetailsModalOpen(false);
        setSelectedContact(null);
    };

    // Table headers configuration
    const tableHeaders = [
        {
            key: 'name',
            label: 'Contact',
            subtitle: 'Contact Details',
            icon: <FaPhone className="w-5 h-5 text-white" />,
            render: (value, row) => (
                <div className="flex items-center space-x-3">
                    <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg">
                        <FaPhone className="w-6 h-6 text-white" />
                    </div>
                    <div>
                        <p className="font-semibold text-gray-900">{row.name}</p>
                        <p className="text-sm text-gray-500">ID: {row.id}</p>
                    </div>
                </div>
            )
        },
        {
            key: 'email',
            label: 'Email',
            subtitle: 'Contact Email',
            isEmail: true
        },
        {
            key: 'phone',
            label: 'Phone',
            subtitle: 'Contact Phone',
            render: (value, row) => (
                <p className="text-gray-700 font-medium">{row.phone || 'Not provided'}</p>
            )
        },
        {
            key: 'subject',
            label: 'Subject',
            subtitle: 'Message Subject',
            render: (value, row) => (
                <p className="text-gray-700 max-w-xs truncate">{row.subject || 'No subject'}</p>
            )
        },
        {
            key: 'status',
            label: 'Status',
            subtitle: 'Message Status',
            render: (value, row) => (
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                    row.status === 'read' 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-yellow-100 text-yellow-800'
                }`}>
                    {row.status === 'read' ? 'Read' : 'Unread'}
                </span>
            )
        },
        {
            key: 'created_at',
            label: 'Received',
            subtitle: 'Message Date',
            isDate: true
        }
    ];

    // Table actions
    const tableActions = [
        {
            icon: <FaEye className="w-4 h-4" />,
            onClick: openContactDetailsModal,
            className: "text-blue-600 hover:bg-blue-50",
            title: "View Details"
        },
        {
            icon: <FaEdit className="w-4 h-4" />,
            onClick: () => {},
            className: "text-green-600 hover:bg-green-50",
            title: "Edit Contact"
        },
        {
            icon: <FaTrashAlt className="w-4 h-4" />,
            onClick: openConfirmationModal,
            className: "text-red-600 hover:bg-red-50",
            title: "Delete Contact"
        }
    ];

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-50 p-6">
            {/* Header */}
            <div className="mb-8">
                <div className="flex items-center justify-between mb-4">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-900 mb-2">Contact Form Management</h1>
                        <p className="text-gray-600">Manage contact form submissions and inquiries</p>
                    </div>
                    <div className="flex items-center space-x-4">
                        <div className="bg-white rounded-xl px-4 py-2 shadow-sm border border-gray-200">
                            <p className="text-sm text-gray-500">Total Messages</p>
                            <p className="text-lg font-bold text-blue-600">{contacts.length}</p>
                        </div>
                    </div>
                </div>

                {/* Search and Filters */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 mb-6">
                    <div className="flex flex-col lg:flex-row items-center justify-between gap-4">
                        {/* Search */}
                        <div className="relative flex-1 max-w-md">
                            <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                            <input
                                type="text"
                                placeholder="Search contacts by name or email..."
                                value={searchQuery}
                                onChange={handleSearchChange}
                                className="modern-input pl-10"
                            />
                        </div>

                        {/* Filters */}
                        <div className="flex items-center space-x-2">
                            <FaFilter className="text-gray-500 w-4 h-4" />
                            <button
                                className={`px-4 py-2 rounded-xl font-medium transition-all duration-200 ${
                                    filter === 'all' 
                                        ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg' 
                                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                }`}
                                onClick={() => handleFilterChange('all')}
                            >
                                All Messages
                            </button>
                            <button
                                className={`px-4 py-2 rounded-xl font-medium transition-all duration-200 ${
                                    filter === 'unread' 
                                        ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg' 
                                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                }`}
                                onClick={() => handleFilterChange('unread')}
                            >
                                Unread
                            </button>
                            <button
                                className={`px-4 py-2 rounded-xl font-medium transition-all duration-200 ${
                                    filter === 'read' 
                                        ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg' 
                                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                }`}
                                onClick={() => handleFilterChange('read')}
                            >
                                Read
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Contact Form Table */}
            <ModernTable
                headers={tableHeaders}
                data={contacts}
                loading={loading}
                emptyMessage="No contact messages found. Try adjusting your search or filter criteria."
                emptyIcon={FaPhone}
                actions={tableActions}
            />

            {/* Pagination */}
            {!loading && contacts.length > 0 && (
                <div className="mt-6">
                    <ReactPaginate
                        previousLabel={<FaAngleDoubleLeft />}
                        nextLabel={<FaAngleDoubleRight />}
                        pageCount={totalPages}
                        onPageChange={handlePageChange}
                        containerClassName="pagination"
                        pageClassName=""
                        pageLinkClassName=""
                        previousClassName=""
                        previousLinkClassName=""
                        nextClassName=""
                        nextLinkClassName=""
                        activeClassName="active"
                        disabledClassName="disabled"
                    />
                </div>
            )}

            {/* Modals */}
            <ConfirmationModal
                isOpen={confirmationModalOpen}
                onRequestClose={closeConfirmationModal}
                onConfirm={handleDeleteContact}
                message="Are you sure you want to delete this contact message? This action cannot be undone."
                isDeleting={isDeleting}
            />

            <Modal
                isOpen={contactDetailsModalOpen}
                onRequestClose={closeContactDetailsModal}
                contentLabel="Contact Details"
                className="modern-modal"
            >
                {contactDetailsLoading ? (
                    <div className="flex justify-center items-center py-8">
                        <Loading />
                    </div>
                ) : (
                    selectedContact && (
                        <div>
                            <h2 className="text-2xl font-bold text-gray-900 mb-6">Contact Details</h2>
                            <div className="space-y-4">
                                <div className="flex items-center space-x-4">
                                    <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                                        <FaPhone className="w-8 h-8 text-white" />
                                    </div>
                                    <div>
                                        <h3 className="text-xl font-semibold text-gray-900">{selectedContact.name}</h3>
                                        <p className="text-gray-500">Contact ID: {selectedContact.id}</p>
                                    </div>
                                </div>
                                
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="bg-gray-50 rounded-lg p-4">
                                        <p className="text-sm font-medium text-gray-500 mb-1">Email</p>
                                        <p className="text-gray-900">{selectedContact.email}</p>
                                    </div>
                                    <div className="bg-gray-50 rounded-lg p-4">
                                        <p className="text-sm font-medium text-gray-500 mb-1">Phone</p>
                                        <p className="text-gray-900">{selectedContact.phone || 'Not provided'}</p>
                                    </div>
                                    <div className="bg-gray-50 rounded-lg p-4">
                                        <p className="text-sm font-medium text-gray-500 mb-1">Subject</p>
                                        <p className="text-gray-900">{selectedContact.subject || 'No subject'}</p>
                                    </div>
                                    <div className="bg-gray-50 rounded-lg p-4">
                                        <p className="text-sm font-medium text-gray-500 mb-1">Status</p>
                                        <p className={`font-medium ${selectedContact.status === 'read' ? 'text-green-600' : 'text-yellow-600'}`}>
                                            {selectedContact.status === 'read' ? 'Read' : 'Unread'}
                                        </p>
                                    </div>
                                    <div className="bg-gray-50 rounded-lg p-4 md:col-span-2">
                                        <p className="text-sm font-medium text-gray-500 mb-1">Message</p>
                                        <p className="text-gray-900 max-h-32 overflow-y-auto">{selectedContact.message || 'No message'}</p>
                                    </div>
                                    <div className="bg-gray-50 rounded-lg p-4">
                                        <p className="text-sm font-medium text-gray-500 mb-1">Received Date</p>
                                        <p className="text-gray-900">
                                            {new Date(selectedContact.created_at).toLocaleDateString()}
                                        </p>
                                    </div>
                                </div>
                            </div>
                            
                            <div className="flex justify-end space-x-3 mt-6">
                                <button
                                    onClick={closeContactDetailsModal}
                                    className="btn-secondary"
                                >
                                    Close
                                </button>
                            </div>
                        </div>
                    )
                )}
            </Modal>
        </div>
    );
};

export default ContactForm;